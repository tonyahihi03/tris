// LocalRDPKitHelper.exe - small helper started by the LocalRDPKit installer.
//
// Modified copy of RdpWrapKitHelper.cs from RDPWrapKit 0.6.7
// (https://github.com/cpdx4/RDPWrapKit, Apache License 2.0). Changes:
//   * removed: .rdp signing and everything that used a certificate store
//   * removed: --protect-for / --protect-machine (machine-wide password blobs)
//   * removed: deleting "deny Remote Desktop logon" rules from accounts/groups
//   * password files are read as UTF-8 and one trailing line break is dropped
//
// Verbs:
//   --verify <file> [publisher]  Authenticode publisher check (WinVerifyTrust)
//   --list-users <out-file>      list enabled local accounts (NetUserEnum)
//   --protect <in> <out>         protect a password so only the current Windows
//                                account can read it back (DPAPI, CurrentUser)
//   --grant-rdp-right <user>     allow Remote Desktop logon for one account
//   --help                       usage screen
//
// Exit codes: 0 ok, 1 verify/resolve failure, 2 file missing, 5 exception,
//             99 invalid arguments
//
// Build:
//   csc.exe /target:exe /reference:System.dll /reference:System.Security.dll /reference:System.Core.dll /out:LocalRDPKitHelper.exe LocalRDPKitHelper.cs

using System;
using System.Collections.Generic;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Security.Principal;
using System.Text;

// ---- Assembly metadata (shown in Windows Explorer -> Properties -> Details) ---

[assembly: AssemblyTitle("LocalRDPKitHelper")]
[assembly: AssemblyDescription("Installer helper for LocalRDPKit: publisher check, local account list, password protection, Remote Desktop logon right")]
[assembly: AssemblyCompany("LocalRDPKit")]
[assembly: AssemblyProduct("LocalRDPKit Installer")]
[assembly: AssemblyCopyright("Copyright © 2024-2026 RDPWrapKit Contributors; modified for LocalRDPKit")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyFileVersion("1.0.0.0")]
[assembly: AssemblyInformationalVersion("1.0.0")]

namespace LocalRDPKit
{
    internal static class LocalRDPKitHelper
    {
        // ---- Constants --------------------------------------------------------

        // Printed on every console message and in the usage screen, so the tool's
        // identity lives in exactly one place (this file is also embedded in the
        // installer, where a stale name is hard to spot).
        private const string PROGRAM_NAME = "LocalRDPKitHelper";
        private const string PROGRAM_VERSION = "1.0.0";

        // ---- Password protection (--protect) ---------------------------------
        // Invoked as:  LocalRDPKitHelper.exe --protect <inPath> <outPath>
        // "Protect" rather than "encrypt": this is DPAPI protection, which the
        // same user on the same machine can reverse - there is no key held here,
        // and the plaintext password never appears on a command line.
        // ProtectedData with the CurrentUser scope produces the DPAPI blob
        // mstsc.exe expects, and the hex encoding matches, so the generated
        // .rdp file stays compatible with mstsc.exe.
        // Exit codes: 0 = written, 2 = input missing, 5 = failure.
        private static int RunProtectSecret(string inPath, string outPath)
        {
            if (string.IsNullOrEmpty(inPath) || !File.Exists(inPath))
            {
                Console.Error.WriteLine(PROGRAM_NAME + ": ERROR: Password staging file not found");
                return 2;
            }
            if (string.IsNullOrEmpty(outPath))
            {
                Console.Error.WriteLine(PROGRAM_NAME + ": ERROR: Missing output path");
                return 99;
            }

            try
            {
                string plaintext = File.ReadAllText(inPath);
                if (plaintext.EndsWith("\r\n", StringComparison.Ordinal))
                    plaintext = plaintext.Substring(0, plaintext.Length - 2);
                // MUST be UTF-16LE. ProtectedData protects
                // Encoding.Unicode.GetBytes(value), and mstsc.exe later treats
                // the unprotected bytes as a wide string. Encoding these as
                // UTF-8 produced a 7-byte "rdp115$" instead of the 14-byte wide
                // form, which mstsc read back as garbage - the saved password
                // was silently wrong.
                byte[] plainBytes = Encoding.Unicode.GetBytes(plaintext);
                byte[] protectedBytes = ProtectedData.Protect(
                    plainBytes, null, DataProtectionScope.CurrentUser);

                StringBuilder hex = new StringBuilder(protectedBytes.Length * 2);
                for (int i = 0; i < protectedBytes.Length; i++)
                {
                    hex.Append(protectedBytes[i].ToString("X2"));
                }

                File.WriteAllText(outPath, hex.ToString());
                Console.WriteLine("ENCRYPT|RESULT=OK|BYTES=" + protectedBytes.Length);
                return 0;
            }
            catch (Exception ex)
            {
                Console.Error.WriteLine(PROGRAM_NAME + ": password protection failed: " + ex.Message);
                return 5;
            }
        }

        // ---- SeRemoteInteractiveLogonRight management (--grant-rdp-right) ------
        // Invoked as:  LocalRDPKitHelper.exe --grant-rdp-right <user>
        //
        // Grants SeRemoteInteractiveLogonRight for the account. An existing deny
        // rule is left alone: somebody put it there on purpose. LSA right changes
        // take effect for NEW logons without a service restart. The caller must
        // be elevated (the installer always is).
        // Exit codes: 0 = granted, 1 = resolution/LSA failure, 99 = bad arguments.
        private static int RunGrantRdpRight(string userName)
        {
            if (string.IsNullOrEmpty(userName))
            {
                Console.Error.WriteLine(PROGRAM_NAME + ": ERROR: --grant-rdp-right requires a user name");
                return 99;
            }

            byte[] sid = LookupSidBytes(userName);
            if (sid == null)
            {
                Console.Error.WriteLine(PROGRAM_NAME + ": ERROR: could not resolve the SID of '" +
                    userName + "'");
                return 1;
            }

            // DIAGNOSTIC: the resolved SID in SDDL form plus its raw bytes, so a
            // field log can prove which account the LSA call targeted.
            Console.WriteLine("DIAG|SID=" + new SecurityIdentifier(sid, 0).Value +
                "|BYTES=" + BitConverter.ToString(sid).Replace("-", ""));

            IntPtr policyHandle = IntPtr.Zero;
            IntPtr sidPtr = IntPtr.Zero;
            IntPtr rightsArrayPtr = IntPtr.Zero;
            IntPtr rightsDataPtr = IntPtr.Zero;
            try
            {
                LSA_OBJECT_ATTRIBUTES attrs = new LSA_OBJECT_ATTRIBUTES();
                attrs.Length = (uint)Marshal.SizeOf(typeof(LSA_OBJECT_ATTRIBUTES));
                // POLICY_VIEW_LOCAL_INFORMATION | POLICY_LOOKUP_NAMES |
                // POLICY_CREATE_ACCOUNT | POLICY_SET_VALUE - the documented mask
                // for reading and writing account rights. (The earlier 0x200 was
                // POLICY_SERVER_ADMIN, which the LSA rejects for this use with
                // Access Denied on non-DC systems.)
                const uint POLICY_VIEW_LOCAL_INFORMATION = 0x00000001;
                const uint POLICY_LOOKUP_NAMES = 0x00000800;
                const uint POLICY_CREATE_ACCOUNT = 0x00000004;
                const uint POLICY_SET_VALUE = 0x00000010;
                uint accessMask = POLICY_VIEW_LOCAL_INFORMATION | POLICY_LOOKUP_NAMES |
                    POLICY_CREATE_ACCOUNT | POLICY_SET_VALUE;
                Console.WriteLine("DIAG|LSA_OPENPOLICY|ACCESS_MASK=0x" + accessMask.ToString("X8"));
                int status = LsaOpenPolicy(IntPtr.Zero, ref attrs, accessMask, out policyHandle);
                if (status != 0)
                {
                    Console.Error.WriteLine(PROGRAM_NAME + ": ERROR: LsaOpenPolicy failed (NTSTATUS=0x" +
                        status.ToString("X8") + ", Win32 error " + LsaNtStatusToWinError(status) + ")");
                    return 1;
                }

                sidPtr = Marshal.AllocHGlobal(sid.Length);
                Marshal.Copy(sid, 0, sidPtr, sid.Length);

                // FIELD LESSON (log 20261123-005606): the previous version packed
                // the LSA_UNICODE_STRING array and its character data into ONE
                // managed byte[] and stored RELATIVE offsets in the Buffer
                // fields. LSA dereferences Buffer as an ABSOLUTE pointer, so a
                // small offset like 16 was read as a near-NULL address and
                // LsaAddAccountRights failed with
                // ERROR_INVALID_PARAMETER (87). The strings now live in their
                // own unmanaged allocations and the Buffer fields hold real
                // pointers (BuildRightArrayUnmanaged below).
                BuildRightArrayUnmanaged(RIGHT_REMOTE_INTERACTIVE,
                    out rightsArrayPtr, out rightsDataPtr);
                // DIAGNOSTIC: enumerate the rights the account holds BEFORE any
                // change, so the log shows whether the right was already there.
                DumpAccountRights(policyHandle, sidPtr, "BEFORE");

                // Grant the Allow right. LsaAddAccountRights is idempotent:
                //    re-granting an existing right is a no-op, so this is safe on
                //    systems where the right was already present.
                int addStatus = LsaAddAccountRights(policyHandle, sidPtr,
                    rightsArrayPtr, 1);
                Console.WriteLine("DIAG|LSA_ADD|NTSTATUS=0x" + addStatus.ToString("X8") +
                    "|WIN32=" + LsaNtStatusToWinError(addStatus));
                if (addStatus != 0)
                {
                    Console.Error.WriteLine(PROGRAM_NAME + ": ERROR: LsaAddAccountRights failed (NTSTATUS=0x" +
                        addStatus.ToString("X8") + ", Win32 error " + LsaNtStatusToWinError(addStatus) + ")");
                    // Dump the post-failure state so the log shows exactly what
                    // the LSA still holds for this account.
                    DumpAccountRights(policyHandle, sidPtr, "AFTER_FAILURE");
                    return 1;
                }

                // DIAGNOSTIC + VERIFICATION: enumerate again so the log proves
                // the Allow right actually landed. The
                // dump also reports whether SeRemoteInteractiveLogonRight is
                // present, which turns the GRANTED line into a verified claim.
                bool verified = DumpAccountRights(policyHandle, sidPtr, "AFTER");

                Console.WriteLine(verified
                    ? "RDP_RIGHT|GRANTED|VERIFIED|USER=" + userName
                    : "RDP_RIGHT|GRANTED|UNVERIFIED|USER=" + userName);
                return 0;
            }
            catch (Exception ex)
            {
                Console.Error.WriteLine(PROGRAM_NAME + ": ERROR: granting the remote logon right failed: " + ex.Message);
                return 5;
            }
            finally
            {
                if (rightsDataPtr != IntPtr.Zero) Marshal.FreeHGlobal(rightsDataPtr);
                if (rightsArrayPtr != IntPtr.Zero) Marshal.FreeHGlobal(rightsArrayPtr);
                if (sidPtr != IntPtr.Zero) Marshal.FreeHGlobal(sidPtr);
                if (policyHandle != IntPtr.Zero) LsaClose(policyHandle);
            }
        }

        // DIAGNOSTIC: write the account's current LSA rights to stdout, one
        // DIAG|RIGHTS_<stage>|RIGHT=<name> line per right, and return True when
        // the SeRemoteInteractiveLogonRight is among them.
        //
        // FIELD LESSON (log 20261123-010400): LsaEnumerateAccountRights returns
        // an array of LSA_UNICODE_STRING STRUCTURES BY VALUE - not an array of
        // pointers. The first version read each slot as a pointer and
        // dereferenced it, which crashed with AccessViolationException AFTER the
        // grant had already succeeded (LSA_ADD NTSTATUS=0x00000000 in the log),
        // making the whole verb look failed. The array is now walked with the
        // correct struct stride, and the entire body is wrapped so no diagnostic
        // can ever crash the verb again.
        private static bool DumpAccountRights(IntPtr policyHandle, IntPtr sidPtr, string stage)
        {
            bool hasRemoteInteractive = false;
            IntPtr rightsPtr = IntPtr.Zero;
            try
            {
                uint count;
                int enumStatus = LsaEnumerateAccountRights(policyHandle, sidPtr,
                    out rightsPtr, out count);
                if (enumStatus != 0)
                {
                    // 0xC0000034 (Win32 1317) = the account holds NO rights yet.
                    int win = LsaNtStatusToWinError(enumStatus);
                    if (win == 1317 || win == 2)
                        Console.WriteLine("DIAG|RIGHTS_" + stage + "|NONE");
                    else
                        Console.WriteLine("DIAG|RIGHTS_" + stage + "|ENUM_FAILED=" + win +
                            "|NTSTATUS=0x" + enumStatus.ToString("X8"));
                    return false;
                }

                int structSize = Marshal.SizeOf(typeof(LSA_UNICODE_STRING));
                for (uint i = 0; i < count; i++)
                {
                    // Slot i is the STRUCT ITSELF at offset i*structSize.
                    IntPtr entry = new IntPtr(rightsPtr.ToInt64() + (long)(i * (uint)structSize));
                    short length = Marshal.ReadInt16(entry, 0);
                    IntPtr buffer = IntPtr.Size == 8
                        ? new IntPtr(Marshal.ReadInt64(entry, 8))
                        : new IntPtr(Marshal.ReadInt32(entry, 8));
                    if (length <= 0 || buffer == IntPtr.Zero)
                        continue;
                    byte[] text = new byte[length];
                    Marshal.Copy(buffer, text, 0, length);
                    string right = Encoding.Unicode.GetString(text);
                    Console.WriteLine("DIAG|RIGHTS_" + stage + "|RIGHT=" + right);
                    if (string.Equals(right, RIGHT_REMOTE_INTERACTIVE, StringComparison.OrdinalIgnoreCase))
                        hasRemoteInteractive = true;
                }
            }
            catch (Exception ex)
            {
                // Diagnostics must never take the verb down.
                Console.WriteLine("DIAG|RIGHTS_" + stage + "|DUMP_FAILED=" + ex.GetType().Name);
            }
            finally
            {
                try { LsaFreeMemory(rightsPtr); } catch { }
            }
            return hasRemoteInteractive;
        }

        // Allocates an unmanaged LSA_UNICODE_STRING[1] whose Buffer field holds
        // an ABSOLUTE pointer to an unmanaged copy of the right name. Both
        // allocations must be freed by the caller (the data block is
        // independent of the array block).
        private static void BuildRightArrayUnmanaged(string right, out IntPtr arrayPtr, out IntPtr dataPtr)
        {
            byte[] text = Encoding.Unicode.GetBytes(right + "\0");
            dataPtr = Marshal.AllocHGlobal(text.Length);
            Marshal.Copy(text, 0, dataPtr, text.Length);

            // LSA_UNICODE_STRING: Length (ushort), MaximumLength (ushort),
            // Buffer (pointer). SizeOf accounts for x64 alignment (16 bytes).
            int structSize = Marshal.SizeOf(typeof(LSA_UNICODE_STRING));
            arrayPtr = Marshal.AllocHGlobal(structSize);
            Marshal.WriteInt16(arrayPtr, 0, (short)(text.Length - 2));        // Length: bytes minus the NUL
            Marshal.WriteInt16(arrayPtr, 2, (short)(text.Length));            // MaximumLength: bytes incl. NUL
            if (IntPtr.Size == 8)
                Marshal.WriteInt64(arrayPtr, 8, dataPtr.ToInt64());           // Buffer (x64)
            else
                Marshal.WriteInt32(arrayPtr, 8, dataPtr.ToInt32());           // Buffer (x86)
        }

        // ---- Publisher verification (--verify) ------------------------------
        // Invoked as:  LocalRDPKitHelper.exe --verify <file> [expectedSubjectSubstring]
        // This exists so the installer can validate a downloaded binary's
        // Authenticode publisher in-process, with no child process.
        // Emits one machine-readable line on stdout as its last line:
        //   VERIFY|STATUS=<status>|IS_MICROSOFT=<True/False>|SUBJECT=...|
        //   ISSUER=...|THUMBPRINT=...|RESULT=<OK|BAD>
        // Exit codes: 0 = RESULT=OK, 1 = RESULT=BAD, 2 = file missing, 99 = bad args.

        private const uint WTD_UI_NONE = 2;
        private const uint WTD_REVOKE_NONE = 0;
        private const uint WTD_CHOICE_FILE = 1;
        private const uint WTD_STATEACTION_VERIFY = 1;
        private const uint WTD_STATEACTION_CLOSE = 2;
        private const uint WTD_CACHE_ONLY_URL_RETRIEVAL = 0x1000;

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        private struct WINTRUST_FILE_INFO
        {
            public uint cbStruct;
            public string pcwszFilePath;
            public IntPtr hFile;
            public IntPtr pgKnownSubject;
        }

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        private struct WINTRUST_DATA
        {
            public uint cbStruct;
            public IntPtr pPolicyCallbackData;
            public IntPtr pSIPClientData;
            public uint dwUIChoice;
            public uint fdwRevocationChecks;
            public uint dwUnionChoice;
            public IntPtr pFile;
            public uint dwStateAction;
            public IntPtr hWVTStateData;
            public IntPtr pwszURLReference;
            public uint dwProvFlags;
            public uint dwUIContext;
        }

        [DllImport("wintrust.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        private static extern uint WinVerifyTrust(IntPtr hwnd, ref Guid actionId, ref WINTRUST_DATA data);

        // WINTRUST_ACTION_GENERIC_VERIFY_V2
        private static readonly Guid WINTRUST_ACTION_GENERIC_VERIFY_V2 =
            new Guid("00AAC56B-CD44-11d0-8CC2-00C04FC295EE");

        // Returns the Authenticode trust status. 0 means the file signature is
        // valid and chains to a trusted root; anything else is a failure code.
        private static uint GetAuthenticodeStatus(string filePath)
        {
            WINTRUST_FILE_INFO fileInfo = new WINTRUST_FILE_INFO();
            fileInfo.cbStruct = (uint)Marshal.SizeOf(typeof(WINTRUST_FILE_INFO));
            fileInfo.pcwszFilePath = filePath;
            fileInfo.hFile = IntPtr.Zero;
            fileInfo.pgKnownSubject = IntPtr.Zero;

            IntPtr fileInfoPtr = Marshal.AllocHGlobal(Marshal.SizeOf(typeof(WINTRUST_FILE_INFO)));
            try
            {
                Marshal.StructureToPtr(fileInfo, fileInfoPtr, false);

                WINTRUST_DATA data = new WINTRUST_DATA();
                data.cbStruct = (uint)Marshal.SizeOf(typeof(WINTRUST_DATA));
                data.dwUIChoice = WTD_UI_NONE;
                data.fdwRevocationChecks = WTD_REVOKE_NONE;
                data.dwUnionChoice = WTD_CHOICE_FILE;
                data.pFile = fileInfoPtr;
                data.dwStateAction = WTD_STATEACTION_VERIFY;
                // Cache-only trust lookup: an installer must never block on a
                // network round trip to a CRL/OCSP responder.
                data.dwProvFlags = WTD_CACHE_ONLY_URL_RETRIEVAL;

                Guid action = WINTRUST_ACTION_GENERIC_VERIFY_V2;
                uint status = WinVerifyTrust(IntPtr.Zero, ref action, ref data);

                // Release the verification state even when it failed.
                data.dwStateAction = WTD_STATEACTION_CLOSE;
                WinVerifyTrust(IntPtr.Zero, ref action, ref data);

                return status;
            }
            finally
            {
                Marshal.DestroyStructure(fileInfoPtr, typeof(WINTRUST_FILE_INFO));
                Marshal.FreeHGlobal(fileInfoPtr);
            }
        }

        private static int RunVerify(string filePath, string expectedPublisher)
        {
            if (string.IsNullOrEmpty(filePath) || !File.Exists(filePath))
            {
                Console.Error.WriteLine(PROGRAM_NAME + ": ERROR: File not found: " + filePath);
                return 2;
            }

            uint status = GetAuthenticodeStatus(filePath);

            string subject = "";
            string signerName = "";
            string issuer = "";
            string thumbprint = "";
            try
            {
                X509Certificate signer = X509Certificate.CreateFromSignedFile(filePath);
                X509Certificate2 signer2 = new X509Certificate2(signer);
                subject = signer2.Subject ?? "";
                signerName = signer2.GetNameInfo(X509NameType.SimpleName, false) ?? "";
                issuer = signer2.Issuer ?? "";
                thumbprint = signer2.Thumbprint ?? "";
            }
            catch (Exception ex)
            {
                // No signer certificate to report. The status code already
                // carries the verdict, so this is not fatal by itself.
                Console.Error.WriteLine(PROGRAM_NAME + ": no signer certificate: " + ex.Message);
            }

            bool isExpectedPublisher = subject.Length > 0
                && string.Equals(signerName, expectedPublisher, StringComparison.OrdinalIgnoreCase);
            bool ok = (status == 0) && isExpectedPublisher;

            string statusText = (status == 0) ? "Valid" : ("Error_0x" + status.ToString("X8"));
            Console.WriteLine(
                "VERIFY|STATUS=" + statusText +
                "|IS_MICROSOFT=" + isExpectedPublisher +
                "|SUBJECT=" + subject +
                "|ISSUER=" + issuer +
                "|THUMBPRINT=" + thumbprint +
                "|RESULT=" + (ok ? "OK" : "BAD"));

            return ok ? 0 : 1;
        }

        // ---- Local user enumeration (--list-users) --------------------------
        // Invoked as:  LocalRDPKitHelper.exe --list-users <out-file>
        //
        // This is the installer's account-list source. NetUserEnum is the native
        // API behind the "User Accounts" control panel: one netapi32 call over
        // the local SAM that returns in tens of milliseconds, so the shortcut and
        // "remove user accounts" pages fill immediately instead of showing a
        // blank list while a query provider loads.
        //
        // Filtering mirrors the installer's original rules exactly:
        //   * enabled accounts only         (UF_ACCOUNTDISABLE cleared)
        //   * truly local accounts only     (SID prefix == machine SID)
        //   * the entry resolves to a user  (SidTypeUser)
        // Built-in accounts (Administrator, Guest, ...) are filtered by the
        // installer (IsExcludedUser), not here - one source of truth.
        //
        // Output: one "name|display" line per account, where display is
        // "name (full name or Microsoft-account e-mail)" when a detail value
        // exists. UTF-8 with BOM.
        // Exit codes: 0 = file written, 1 = enumeration failed, 99 = bad args.

        private const uint FILTER_NORMAL_ACCOUNT = 0x0002;
        private const uint UF_ACCOUNTDISABLE = 0x0002;
        private const int NERR_Success = 0;
        private const int ERROR_MORE_DATA = 234;
        private const int ERROR_INSUFFICIENT_BUFFER = 122;
        private const uint SidTypeUser = 1;

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        private struct USER_INFO_2
        {
            public string name;             // usri2_name
            public string password;         // usri2_password (always NULL on read)
            public uint password_age;
            public uint priv;
            public string home_dir;
            public string comment;
            public uint flags;
            public string script_path;
            public uint auth_flags;
            public string full_name;
            public string usr_comment;
            public string parms;
            public string workstations;
            public uint last_logon;
            public uint last_logoff;
            public uint acct_expires;
            public uint max_storage;
            public uint units_per_week;
            public IntPtr logon_hours;
            public uint bad_pw_count;
            public uint num_logons;
            public string logon_server;
            public uint country_code;
            // usri2_code_page is deliberately NOT declared. The record netapi32
            // writes on Windows 10/11 x64 is 152 bytes (its string data starts at
            // +152), while the older SDK layout pads the trailing pointer out to
            // 160. Nothing here reads past +148, so leaving it out keeps this
            // declaration correct for both shapes.
        }

        [DllImport("netapi32.dll", CharSet = CharSet.Unicode)]
        private static extern int NetUserEnum(string serverName, uint level, uint filter,
            out IntPtr bufPtr, uint prefMaxLen, out uint entriesRead, out uint totalEntries,
            ref uint resumeHandle);

        [DllImport("netapi32.dll", CharSet = CharSet.Unicode)]
        private static extern int NetUserGetInfo(string serverName, string userName, uint level,
            out IntPtr bufPtr);

        [DllImport("netapi32.dll")]
        private static extern int NetApiBufferFree(IntPtr buffer);

        [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        private static extern bool LookupAccountName(string systemName, string accountName,
            IntPtr sid, ref uint cbSid, StringBuilder referencedDomainName,
            ref uint cbReferencedDomainName, out uint peUse);

        // Well-known LSA right names (English on every locale; the LSA stores
        // these programmatic names untranslated).
        private const string RIGHT_REMOTE_INTERACTIVE = "SeRemoteInteractiveLogonRight";

        // ---- Remote-interactive logon right management (--grant-rdp-right) ------
        // Group membership alone does not authorise an RDP logon: the LSA also
        // enforces SeRemoteInteractiveLogonRight (and its Deny twin). Machines
        // hardened by policy (or by an earlier tool) can hold an explicit Deny or
        // a restrictively small Allow list, which surfaces to the client as
        // "The connection was denied because the user account is not authorized
        // for remote login." (ERROR_LOGON_NOT_GRANTED, 1327) even though the
        // account is in Administrators and its password validates.
        // NOTE: the old LSAD_ACCESS_EXECUTE = 0x200 constant is gone - 0x200 is
        // POLICY_SERVER_ADMIN, not POLICY_EXECUTE, and RunGrantRdpRight now
        // builds its correct access mask inline.

        [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        private static extern int LsaOpenPolicy(IntPtr systemName, ref LSA_OBJECT_ATTRIBUTES attrs,
            uint desiredAccess, out IntPtr policyHandle);

        [DllImport("advapi32.dll", SetLastError = true)]
        private static extern int LsaAddAccountRights(IntPtr policyHandle, IntPtr accountSid,
            IntPtr userRights, uint countOfRights);

        // Diagnostics: list the rights an account currently holds, so a failed
        // grant can be compared against the pre-existing state in the field log.
        [DllImport("advapi32.dll", SetLastError = true)]
        private static extern int LsaEnumerateAccountRights(IntPtr policyHandle, IntPtr accountSid,
            out IntPtr userRights, out uint countOfRights);

        [DllImport("advapi32.dll", SetLastError = true)]
        private static extern int LsaFreeMemory(IntPtr buffer);

        [DllImport("advapi32.dll", SetLastError = true)]
        private static extern int LsaClose(IntPtr objectHandle);

        [DllImport("advapi32.dll", SetLastError = true)]
        private static extern int LsaNtStatusToWinError(int status);

        [StructLayout(LayoutKind.Sequential)]
        private struct LSA_OBJECT_ATTRIBUTES
        {
            public uint Length;
            public IntPtr RootDirectory;
            public IntPtr ObjectName;
            public uint Attributes;
            public IntPtr SecurityDescriptor;
            public IntPtr SecurityQualityOfService;
        }

        // LsaAddAccountRights takes an LSA_UNICODE_STRING
        // array; the strings live in unmanaged memory for the duration of the call.
        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        private struct LSA_UNICODE_STRING
        {
            public ushort Length;
            public ushort MaximumLength;
            public IntPtr Buffer;
        }

        private static int RunListUsers(string outPath)
        {
            if (string.IsNullOrEmpty(outPath))
            {
                Console.Error.WriteLine(PROGRAM_NAME + ": ERROR: --list-users requires an output file path");
                return 99;
            }

            byte[] machineSid = LookupSidBytes(Environment.MachineName);
            if (machineSid == null)
            {
                Console.Error.WriteLine(PROGRAM_NAME + ": ERROR: could not resolve the local machine SID");
                return 1;
            }

            List<string> names = EnumLocalUserNames();
            if (names == null)
            {
                Console.Error.WriteLine(PROGRAM_NAME + ": ERROR: NetUserEnum failed");
                return 1;
            }

            List<string> lines = new List<string>();
            for (int i = 0; i < names.Count; i++)
            {
                string loginName = names[i];

                // A name that starts with a single quote is not a usable login
                // name.
                if (loginName.Length == 0 || loginName[0] == '\'')
                    continue;

                USER_INFO_2 info;
                if (!TryGetUserInfo(loginName, out info))
                    continue;

                // Disabled accounts are never selectable in the wizard.
                if ((info.flags & UF_ACCOUNTDISABLE) != 0)
                    continue;

                byte[] sid;
                uint sidType;
                if (!TryLookupSid(loginName, out sid, out sidType))
                    continue;
                if (sidType != SidTypeUser || !SidBelongsToMachine(sid, machineSid))
                    continue;

                lines.Add(loginName + "|" + BuildDisplayLabel(loginName, info.full_name, sid));
            }

            File.WriteAllLines(outPath, lines.ToArray(), new UTF8Encoding(true));
            Console.WriteLine("LISTUSERS|RESULT=OK|COUNT=" + lines.Count);
            return 0;
        }

        // Level 0 is used for the enumeration itself because it is the only level
        // whose record shape is fixed by the ABI: one LPWSTR per entry, so the
        // stride is exactly one pointer. The level-2 record length differs between
        // Windows builds (152 bytes on Win11 x64 vs 160 in the SDK header), which
        // makes walking a level-2 *array* unsafe - it produced an access violation
        // the first time this was written. Details are therefore fetched per
        // account with NetUserGetInfo, which returns a single record and costs
        // microseconds.
        private static List<string> EnumLocalUserNames()
        {
            List<string> names = new List<string>();
            IntPtr bufPtr = IntPtr.Zero;
            uint resumeHandle = 0;
            int status = NERR_Success;

            try
            {
                do
                {
                    uint entriesRead;
                    uint totalEntries;
                    status = NetUserEnum(null, 0, FILTER_NORMAL_ACCOUNT, out bufPtr, 0xFFFFFFFF,
                        out entriesRead, out totalEntries, ref resumeHandle);

                    if (status != NERR_Success && status != ERROR_MORE_DATA)
                        break;

                    for (uint i = 0; i < entriesRead; i++)
                    {
                        IntPtr namePtr = Marshal.ReadIntPtr(bufPtr, (int)i * IntPtr.Size);
                        if (namePtr == IntPtr.Zero)
                            continue;
                        string name = Marshal.PtrToStringUni(namePtr);
                        if (!string.IsNullOrEmpty(name))
                            names.Add(name.Trim());
                    }

                    if (bufPtr != IntPtr.Zero)
                    {
                        NetApiBufferFree(bufPtr);
                        bufPtr = IntPtr.Zero;
                    }
                }
                while (status == ERROR_MORE_DATA);
            }
            finally
            {
                if (bufPtr != IntPtr.Zero)
                    NetApiBufferFree(bufPtr);
            }

            if (status != NERR_Success && status != ERROR_MORE_DATA)
                return null;

            return names;
        }

        // One USER_INFO_2 record (flags + full name) for a single account.
        private static bool TryGetUserInfo(string loginName, out USER_INFO_2 info)
        {
            info = new USER_INFO_2();
            IntPtr bufPtr = IntPtr.Zero;
            try
            {
                int status = NetUserGetInfo(null, loginName, 2, out bufPtr);
                if (status != NERR_Success || bufPtr == IntPtr.Zero)
                    return false;
                info = (USER_INFO_2)Marshal.PtrToStructure(bufPtr, typeof(USER_INFO_2));
                return true;
            }
            finally
            {
                if (bufPtr != IntPtr.Zero)
                    NetApiBufferFree(bufPtr);
            }
        }

        private static byte[] LookupSidBytes(string accountName)
        {
            byte[] sid;
            uint sidType;
            if (!TryLookupSid(accountName, out sid, out sidType))
                return null;
            return sid;
        }

        // Two-pass LookupAccountName: the first call only learns the buffer sizes.
        private static bool TryLookupSid(string accountName, out byte[] sid, out uint sidType)
        {
            sid = null;
            sidType = 0;
            uint cbSid = 0;
            uint cbDomain = 0;
            uint use;

            if (LookupAccountName(null, accountName, IntPtr.Zero, ref cbSid, null, ref cbDomain, out use))
                return false;   // should never succeed without a buffer
            if (Marshal.GetLastWin32Error() != ERROR_INSUFFICIENT_BUFFER || cbSid == 0)
                return false;

            IntPtr sidPtr = Marshal.AllocHGlobal((int)cbSid);
            try
            {
                uint cbSidLocal = cbSid;
                StringBuilder domain = new StringBuilder((int)cbDomain + 1);
                if (!LookupAccountName(null, accountName, sidPtr, ref cbSidLocal, domain, ref cbDomain, out use))
                    return false;

                byte[] copy = new byte[cbSidLocal];
                Marshal.Copy(sidPtr, copy, 0, (int)cbSidLocal);
                sid = copy;
                sidType = use;
                return true;
            }
            finally
            {
                Marshal.FreeHGlobal(sidPtr);
            }
        }

        // A local account SID is the machine SID plus one extra sub-authority (the
        // RID), so this is exactly "same SAM domain". The sub-authority COUNT byte
        // must be skipped when comparing (the machine SID has 4 of them, an account
        // SID has 5), which is why a naive byte-prefix test rejected every account.
        private static bool SidBelongsToMachine(byte[] sid, byte[] machineSid)
        {
            if (sid == null || machineSid == null)
                return false;
            if (sid.Length < 8 || machineSid.Length < 8)
                return false;

            int userSubCount = sid[1];
            int machineSubCount = machineSid[1];
            if (userSubCount != machineSubCount + 1)
                return false;
            if (sid.Length < 8 + userSubCount * 4 || machineSid.Length < 8 + machineSubCount * 4)
                return false;

            // Identifier authority (bytes 2..7): S-1-5-...
            for (int i = 2; i < 8; i++)
            {
                if (sid[i] != machineSid[i])
                    return false;
            }
            // Sub-authorities minus the trailing RID.
            for (int i = 0; i < machineSubCount * 4; i++)
            {
                if (sid[8 + i] != machineSid[8 + i])
                    return false;
            }
            return true;
        }

        private static string BuildDisplayLabel(string loginName, string fullName, byte[] sid)
        {
            string detail = (fullName == null) ? "" : fullName.Trim();
            if (detail.Length == 0)
                detail = ReadIdentityCacheUserName(sid);
            if (detail.Length == 0 || string.Equals(detail, loginName, StringComparison.OrdinalIgnoreCase))
                return loginName;
            return loginName + " (" + detail + ")";
        }

        // Microsoft-account (online) logins store their e-mail address here.
        private static string ReadIdentityCacheUserName(byte[] sid)
        {
            try
            {
                if (sid == null)
                    return "";
                string sidString = new SecurityIdentifier(sid, 0).Value;
                if (string.IsNullOrEmpty(sidString))
                    return "";
                using (Microsoft.Win32.RegistryKey key = Microsoft.Win32.Registry.LocalMachine.OpenSubKey(
                    @"SOFTWARE\Microsoft\IdentityStore\Cache\" + sidString +
                    @"\IdentityCache\" + sidString))
                {
                    if (key == null)
                        return "";
                    object value = key.GetValue("UserName");
                    if (value == null)
                        return "";
                    string text = Convert.ToString(value);
                    return (text == null) ? "" : text.Trim();
                }
            }
            catch (Exception)
            {
                return "";
            }
        }

        // ---- Entry point -----------------------------------------------------

        // True when arg matches any of the supplied verb spellings.
        private static bool IsVerb(string arg, params string[] spellings)
        {
            for (int i = 0; i < spellings.Length; i++)
            {
                if (string.Equals(arg, spellings[i], StringComparison.OrdinalIgnoreCase))
                    return true;
            }
            return false;
        }

        private static void PrintUsage(TextWriter writer)
        {
            writer.WriteLine(PROGRAM_NAME + " " + PROGRAM_VERSION + " - LocalRDPKit installer helper");
            writer.WriteLine();
            writer.WriteLine("  " + PROGRAM_NAME + ".exe --verify <file> [publisher]");
            writer.WriteLine("      Authenticode publisher check (default Microsoft Corporation).");
            writer.WriteLine("  " + PROGRAM_NAME + ".exe --list-users <out-file>");
            writer.WriteLine("      List enabled local accounts as: <login>|<display> per line.");
            writer.WriteLine("  " + PROGRAM_NAME + ".exe --protect <plain-file> <out-file>");
            writer.WriteLine("      Protect a password; only the current Windows account can read it back.");
            writer.WriteLine("  " + PROGRAM_NAME + ".exe --grant-rdp-right <user>");
            writer.WriteLine("      Allow Remote Desktop logon for one account.");
            writer.WriteLine("  " + PROGRAM_NAME + ".exe --help");
            writer.WriteLine("      Show this screen.");
            writer.WriteLine();
            writer.WriteLine("Exit codes: 0 ok, 1 verify/resolve failure, 2 file missing,");
            writer.WriteLine("            5 exception, 99 bad arguments.");
        }

        private static int Main(string[] args)
        {
            try
            {
                string verb = args.Length >= 1 ? args[0] : "";
                string arg1 = args.Length >= 2 ? args[1].Trim('"') : "";
                string arg2 = args.Length >= 3 ? args[2].Trim('"') : "";

                if (IsVerb(verb, "--help", "-h", "-?", "/?"))
                {
                    PrintUsage(Console.Out);
                    return 0;
                }
                if (IsVerb(verb, "--protect"))
                    return RunProtectSecret(arg1, arg2);
                if (IsVerb(verb, "--grant-rdp-right"))
                    return RunGrantRdpRight(arg1);
                if (IsVerb(verb, "--verify"))
                    return RunVerify(arg1, arg2.Length > 0 ? arg2 : "Microsoft Corporation");
                if (IsVerb(verb, "--list-users"))
                    return RunListUsers(arg1);

                Console.Error.WriteLine(PROGRAM_NAME + ": ERROR: missing or unknown arguments");
                PrintUsage(Console.Error);
                return 99;
            }
            catch (Exception ex)
            {
                Console.Error.WriteLine(PROGRAM_NAME + ": ERROR: " + ex.GetType().Name + ": " + ex.Message);
                return 5;
            }
        }
    }
}
