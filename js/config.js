/* Your files and settings.
   song / songTitle: the mp3 for the player and its name
   songVolume: starting volume, 0 to 1 (visitors can change it with the slider)
   autoplaySong: start the song by itself when the intro ends
   introVideo / introVideoWebm: the intro clip (made from the GIF) in two formats; introImage: its first frame
   slashAt: second in the clip when the red ink slash starts (her swing)
   slashY / slashAngle: where the cut crosses the clip (0 = top, 1 = bottom) and its tilt in degrees
   avatarVideo / bgVideo: optional webm videos for the avatar circle and the first slide */
const CONFIG = {
  song: 'assets/in-the-sea-aac.mp4', songFallback: 'assets/in-the-sea.mp3', songTitle: 'in the sea', songLength: 62.06, songVolume: 0.5, autoplaySong: true,
  introVideo: 'assets/intro.mp4', introVideoWebm: 'assets/intro.webm', introImage: 'assets/intro.webp', slashAt: 1.1, slashY: 0.64, slashAngle: 6,
  slashSound: 'assets/sfx-slash.mp3', slashHit: 0.34, slashGain: 0.85,
  // ink colors: the brush ring around the picture, a slash, and the flood of an ace
  inkRing: '#f1ecff', inkCut: '#ff3358', inkAce: '#06040a',
  // slashing the picture: one kill sound per slash in a streak, the 5th is the ace, then the picture recharges
  killSounds: ['assets/kill-1.mp3', 'assets/kill-2.mp3', 'assets/kill-3.mp3', 'assets/kill-4.mp3', 'assets/kill-5.mp3'],
  killLevel: [1, 0.89, 0.95, 1.05, 0.84], killGain: 1.1, streakGap: 3000, killMinGap: 220, aceCooldown: 5000,
  avatarVideo: '', bgVideo: '',
  // Live Discord status: your Discord user ID (a long number). The account also has to be in the
  // Lanyard Discord server (discord.gg/lanyard) for this to work. Leave it empty to hide the card.
  discordId: '650593260045074448',
  // Visitor count: your GoatCounter code (the part before .goatcounter.com). In GoatCounter's settings,
  // tick "Allow adding visitor counts on your website". Leave it empty to hide the count.
  goatcounter: ''
};
