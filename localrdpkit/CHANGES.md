# Changes from RDPWrapKit 0.6.7

LocalRDPKit is a modified version of [RDPWrapKit](https://github.com/cpdx4/RDPWrapKit) (commit `f37e96b`), Apache License 2.0.

## Removed

| RDPWrapKit 0.6.7 | LocalRDPKit |
|---|---|
| Creates its own certificate, puts it in the Windows trusted root store and signs shortcuts with it | No certificate, no signing, no certificate store is touched |
| Adds its certificate to the list of trusted Remote Desktop publishers | Removed |
| Accepts the Remote Desktop launch warning on your behalf (`RdpLaunchConsentAccepted`) | Removed, Windows asks as usual |
| Marks this PC's Remote Desktop certificate as trusted in advance | Removed |
| Shortcuts connect without checking the server (`authentication level:i:0`) | Shortcuts warn (`authentication level:i:2`) |
| Deletes "deny Remote Desktop logon" rules for whole groups such as Everyone | Never deletes deny rules |
| Turns off password expiry for every local account | Only for the accounts it creates |
| Advises turning Smart App Control off | Advice removed |
| Advises making your main account an administrator | Advice removed, a standard account is fine |
| Contacts a website for updates at every start | Removed |

## Changed

- New accounts are standard users. RDPWrapKit made them administrators.
- On Windows without a usable *Remote Desktop Users* group, the account gets a permission on the Remote Desktop listener (`Win32_TSPermissionsSetting.AddAccount`) instead of administrator rights.
- New passwords need at least 8 characters and must differ from the username.
- Passwords never appear in a command line or a script file. A saved password can be read only by the Windows account that ran Setup, not by every account on the PC.
- Network Level Authentication, TLS and high encryption are switched on.
- Windows Firewall blocks Remote Desktop from every other device. Only this PC can connect.
- The original value of every changed machine setting is saved first. Uninstall puts it back, from the wizard and from Windows' list of apps.
- User names and file names are escaped before they are used in PowerShell.
- The "restore TermService" quick fix uses the original Windows file unless TermWrap is installed.

## Unchanged

`TermWrap.dll` and `Zydis.dll` are the files of the official TermWrap 0.7 release. `build.bat` checks their SHA-256.
