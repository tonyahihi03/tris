/* Everything you might want to change is in this file. */
const CONFIG = {
  /* The look of the page. 'auto' is Christmas from 1 December to 6 January and the purple sea for the rest
     of the year. To keep one of them all year, write 'christmas' or 'sea'.
     Adding ?season=sea or ?season=christmas to the address shows either one without changing anything. */
  season: 'auto',

  /* The song in the player. songVolume goes from 0 to 1, and visitors can change it with the slider.
     autoplaySong starts it by itself when the opening ends. */
  song: 'assets/in-the-sea-aac.mp4', songFallback: 'assets/in-the-sea.mp3', songTitle: 'in the sea', songLength: 62.06, songVolume: 0.5, autoplaySong: true,

  /* The slash sound for the picture. slashHit is the moment in the file, in seconds, where the blade lands. */
  slashSound: 'assets/sfx-slash.mp3', slashHit: 0.34, slashGain: 0.85,

  /* Slashing the picture: one kill sound per slash in a streak, the 5th is the ace, then the picture recharges. */
  killSounds: ['assets/kill-1.mp3', 'assets/kill-2.mp3', 'assets/kill-3.mp3', 'assets/kill-4.mp3', 'assets/kill-5.mp3'],
  killLevel: [1, 0.89, 0.95, 1.05, 0.84], killGain: 1.1, streakGap: 3000, killMinGap: 220, aceCooldown: 5000,

  /* The range runs on these Valorant settings. rangeBest is your own best time in seconds, for example 2.84.
     Visitors see it as the time to beat. While it is 0, nothing is shown. */
  valorant: { dpi: 800, sens: 0.367 },
  rangeBest: 0,

  /* Optional webm videos for the round picture and the first screen. */
  avatarVideo: '', bgVideo: '',

  /* Live Discord status: your Discord user ID (a long number). The account also has to be in the
     Lanyard Discord server (discord.gg/lanyard) for this to work. Leave it empty to hide the card. */
  discordId: '650593260045074448',

  /* Visitor count: your GoatCounter code (the part before .goatcounter.com). In GoatCounter's settings,
     tick "Allow adding visitor counts on your website". Leave it empty to hide the count. */
  goatcounter: ''
};

/* pick the look before anything is drawn, so the page never flashes the wrong colours */
{
  const now = new Date(), m = now.getMonth(), asked = (location.search.match(/[?&]season=(christmas|sea)\b/) || [])[1];
  CONFIG.look = asked || (CONFIG.season !== 'auto' ? CONFIG.season : m === 11 || (m === 0 && now.getDate() <= 6) ? 'christmas' : 'sea');
  document.documentElement.classList.toggle('xmas', CONFIG.look === 'christmas');
  if (CONFIG.look === 'christmas') document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#040b09');
}
