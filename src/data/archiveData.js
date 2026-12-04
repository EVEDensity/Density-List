import { publicUrl } from '../publicUrl.js';

/**
 * 档案目录。演示文案，不是实拍成片。
 * 新增一盘：追加一条记录，把 mp4 放到 public/videos/，videoUrl 写成 /videos/文件名.mp4。
 * HUD 的总数按本数组长度计算。
 *
 * prompts[].t 是秒。点击时间戳会把画面跳到这个时间。
 */

export function pad(n) {
  return String(n).padStart(2, '0');
}

export function formatTimecode(seconds, fps = 24) {
  const rate = Number(fps) > 0 ? Number(fps) : 24;
  const safe = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const total = Math.floor(safe * rate + 1e-4);
  const frames = total % rate;
  const whole = Math.floor(total / rate);
  const s = whole % 60;
  const m = Math.floor(whole / 60) % 60;
  const h = Math.floor(whole / 3600);
  return `${pad(h)}:${pad(m)}:${pad(s)}:${pad(frames)}`;
}

export const META_KEYS = [
  ['lens', 'LENS'],
  ['body', 'BODY'],
  ['ratio', 'RATIO'],
  ['fps', 'FPS'],
  ['gate', 'GATE'],
  ['process', 'PROCESS'],
];

export const archive = [
  {
    id: '01',
    title: 'Infinite Poolrooms',
    videoUrl: publicUrl('/videos/01.mp4'),
    metadata: {
      lens: '24mm',
      body: 'Digital plate',
      ratio: '16:9',
      fps: 30,
      gate: '1080p',
      process: 'Hi3D pass 04',
    },
    prompts: [
      {
        t: 0,
        slug: 'ESTABLISH',
        text: 'An endless indoor pool, yellow tile and still water under a grid of fluorescent tubes. 24mm, eye height, no people and no exit in frame. The camera is already drifting forward, as if the room repeats past the far wall.',
      },
      {
        t: 11,
        slug: 'DRIFT',
        text: 'Keep the move level. Columns and lane lines slide past and return in the same order. Reflections stay too clean. A hum sits in the lights. Do not reveal a door, a window, or the outside.',
      },
      {
        t: 22,
        slug: 'HOLD',
        text: 'Arrive at another identical bay and let the drift die. Water, tile, and tubes hold. The next room is already the same room. End before any title or cut to black.',
      },
    ],
  },
  {
    id: '02',
    title: 'Night Ferry, Unmanned',
    videoUrl: publicUrl('/videos/02.mp4'),
    metadata: {
      lens: '50mm',
      body: 'Aaton XTR',
      ratio: '1.85:1',
      fps: 24,
      gate: '3-perf',
      process: 'Hi3D pass 02',
    },
    prompts: [
      {
        t: 0,
        slug: 'DECK',
        text: 'An empty car deck on a night ferry. Sodium practicals, puddles, painted arrows worn to the metal. 50mm from inside a lane, looking toward the closed bow door. The ship hum is visible only as a faint vibration in the puddles.',
      },
      {
        t: 5,
        slug: 'CROSS',
        text: 'A slow push in. A chain swings once and settles. No vehicles, no crew. Reflections stretch and break. Keep the color to sodium, steel, and black water glimpsed through a scupper.',
      },
      {
        t: 11,
        slug: 'DOOR',
        text: 'Stop short of the bow door. A red instruction placard is out of focus at the edge. Hold. Somewhere above, a footstep crosses and fades. The deck stays unmanned.',
      },
    ],
  },
  {
    id: '03',
    title: 'Glasshouse at Blue Hour',
    videoUrl: publicUrl('/videos/03.mp4'),
    metadata: {
      lens: '32mm',
      body: 'Arriflex 235',
      ratio: '1.66:1',
      fps: 24,
      gate: '3-perf',
      process: 'Hi3D volume',
    },
    prompts: [
      {
        t: 0,
        slug: 'EXTERIOR',
        text: 'A Victorian glasshouse seen from the gravel path at blue hour. Interior tungsten against a deep blue sky. 32mm, static, condensation starting on the nearer panes. One door propped with a brick.',
      },
      {
        t: 4,
        slug: 'ENTER',
        text: 'Cut closer, still outside. A hand is not in frame. The door moves an inch in the wind and taps the brick. Leaves inside throw soft shadows on the glass. No faces.',
      },
      {
        t: 8.5,
        slug: 'PANE',
        text: 'A tight pane fills the frame. The garden beyond is a blur of blue, the interior a blur of warm leaves. A drop of condensation releases and runs. Hold until the drop leaves the glass.',
      },
    ],
  },
  {
    id: '04',
    title: 'The Last Overhead Fluorescent',
    videoUrl: publicUrl('/videos/04.mp4'),
    metadata: {
      lens: '35mm',
      body: 'Panaflex',
      ratio: '1.85:1',
      fps: 24,
      gate: '4-perf',
      process: 'Hi3D pass 06',
    },
    prompts: [
      {
        t: 0,
        slug: 'OFFICE',
        text: 'An open office after hours, one fluorescent still on at the far end. Everything else is practical-off, city light through blinds. Desks cleared, one chair not pushed in. 35mm, slow dolly down the aisle.',
      },
      {
        t: 5.5,
        slug: 'BUZZ',
        text: 'Pass dark desks. A monitor LED blinks once on a sleeping tower. The lit bay ahead flickers, almost fails, then holds. No people. Carpet muted, metal drawer fronts catching a thin line of the tube.',
      },
      {
        t: 12,
        slug: 'BAY',
        text: 'Arrive under the working tube. It hums in the picture as a faint roll in the highlight. An empty mug, a ring dried inside. Hold, then the tube ticks and steadies.',
      },
    ],
  },
  {
    id: '05',
    title: 'Dust in the Projector Gate',
    videoUrl: publicUrl('/videos/05.mp4'),
    metadata: {
      lens: '75mm',
      body: 'Arri 416',
      ratio: '2.39:1',
      fps: 24,
      gate: 'super 16',
      process: 'Hi3D plate',
    },
    prompts: [
      {
        t: 0,
        slug: 'BOOTH',
        text: 'A projection booth, lamp warmed up, no film threaded. The beam is visible in dust between the lamphouse and the port glass. 75mm, static, the frame cropped by the port edge.',
      },
      {
        t: 3.5,
        slug: 'GATE',
        text: 'Closer on the empty gate. A hair and a speck of dust sit in the beam and bloom. The auditorium beyond the port is a dark rectangle with three exit lamps.',
      },
      {
        t: 8,
        slug: 'BEAM',
        text: 'Rack focus from the dust to the port glass, then back. The beam never finds a picture. End with the dust sharp and the exits soft.',
      },
    ],
  },
  {
    id: '06',
    title: 'River Under the Overpass',
    videoUrl: publicUrl('/videos/06.mp4'),
    metadata: {
      lens: '24mm',
      body: 'Bolex H16',
      ratio: '1.37:1',
      fps: 24,
      gate: '16mm',
      process: 'Hi3D pass 01',
    },
    prompts: [
      {
        t: 0,
        slug: 'ARCH',
        text: 'Under a concrete road bridge, looking along a low river. Daylight enters in slabs between the beams. 24mm, tripod in the shallows, slight swell if the head is not perfectly steady. 16mm grain, not digital noise.',
      },
      {
        t: 4,
        slug: 'TRAFFIC',
        text: 'A truck crosses above. The shadow travels the water and the opposite bank. A plastic bottle turns in an eddy and does not leave. No sky except a bright crack at the far mouth of the bridge.',
      },
      {
        t: 9,
        slug: 'MOUTH',
        text: 'Hold as the water carries light toward the camera. The far opening flares, then a cloud kills it. The arch returns to grey. Stay until the bottle comes around again.',
      },
    ],
  },
  {
    id: '07',
    title: 'A Room That Kept the Weather',
    videoUrl: publicUrl('/videos/07.mp4'),
    metadata: {
      lens: '40mm',
      body: 'Arriflex 35 BL',
      ratio: '1.85:1',
      fps: 24,
      gate: '4-perf',
      process: 'Hi3D pass 03',
    },
    prompts: [
      {
        t: 0,
        slug: 'ROOM',
        text: 'A shut-up sitting room, curtains half drawn, rain on the glass. One armchair, a cold fireplace, wallpaper lifting at the skirting. 40mm from the doorway, static. The only motion is rain and the curtain hem.',
      },
      {
        t: 6,
        slug: 'LIGHT',
        text: 'Cloud moves. A pale patch of sun crosses the armchair and the empty grate, then leaves. Dust in the shaft. No one enters. The room keeps the weather and nothing else.',
      },
      {
        t: 12,
        slug: 'HEM',
        text: 'Lower the frame to the curtain hem and the wet light on the floorboards. A draft pushes the cloth once. Settle. End on the dark line where the polish has worn off the board.',
      },
    ],
  },
  {
    id: '08',
    title: 'Red Tally in an Empty Booth',
    videoUrl: publicUrl('/videos/08.mp4'),
    metadata: {
      lens: '50mm',
      body: 'Sony BVW-400',
      ratio: '4:3',
      fps: 24,
      gate: 'video',
      process: 'Hi3D pass 05',
    },
    prompts: [
      {
        t: 0,
        slug: 'BAY',
        text: 'A commentary booth above an empty sports hall. A red tally lamp is lit on a camera that has no operator. 50mm through the glass from the gantry. House lights at half. Court markings dull.',
      },
      {
        t: 4,
        slug: 'GLASS',
        text: 'The reflection of the booth mixes with the court. A headset rests on the desk. The tally does not blink. Somewhere a ventilation fan cycles off and the fine vibration in the glass stops.',
      },
      {
        t: 9,
        slug: 'TALLY',
        text: 'Punch in until the tally is a red disc and the hall is a soft grey. Hold. The lamp stays on. No replay, no crowd, no voice.',
      },
    ],
  },
  {
    id: '09',
    title: 'Orchard After the Frost',
    videoUrl: publicUrl('/videos/09.mp4'),
    metadata: {
      lens: '85mm',
      body: 'Arriflex 235',
      ratio: '2.39:1',
      fps: 24,
      gate: '4-perf',
      process: 'Hi3D volume',
    },
    prompts: [
      {
        t: 0,
        slug: 'ROW',
        text: 'Dawn in a low orchard. Frost on the grass between rows, fruit already picked, a few leaves blackened. 85mm compressed rows, camera at chest height on a short track, moving with the row not across it.',
      },
      {
        t: 5,
        slug: 'BREATH',
        text: 'No person, but breath would have shown. Instead a strip of mist slides between two trunks and thins. The sun is not in frame, only a warm edge on the bark. Background rows fall to soft circles.',
      },
      {
        t: 10.5,
        slug: 'END',
        text: 'The track ends at a broken stake and a tied ribbon. Stop. The ribbon turns once and hangs. Frost on the grass does not melt in the time we watch.',
      },
    ],
  },
  {
    id: '10',
    title: 'Platform 4, No Announcement',
    videoUrl: publicUrl('/videos/10.mp4'),
    metadata: {
      lens: '35mm',
      body: 'Eclair NPR',
      ratio: '1.66:1',
      fps: 24,
      gate: '3-perf',
      process: 'Hi3D pass 02',
    },
    prompts: [
      {
        t: 0,
        slug: 'PLATFORM',
        text: 'A regional platform at night, number 4 painted on a post. Fluorescent canopy, wet concrete, a departure board stuck on an earlier hour. 35mm, static, looking down the platform toward a signal showing red.',
      },
      {
        t: 4.5,
        slug: 'BOARD',
        text: 'No train. A speaker grille is in the upper corner and stays silent. Wind moves a paper timetable in its case. The signal remains red. One bench, no luggage.',
      },
      {
        t: 10,
        slug: 'SIGNAL',
        text: 'A goods train passes on the far line, not stopping, mostly dark wagons and one lit cab. After it, the signal is still red. Hold on the empty platform and the wrong time on the board.',
      },
    ],
  },
  {
    id: '11',
    title: 'Kitchen Light, 4:12 A.M.',
    videoUrl: publicUrl('/videos/11.mp4'),
    metadata: {
      lens: '28mm',
      body: 'Arriflex 235',
      ratio: '1.85:1',
      fps: 24,
      gate: '3-perf',
      process: 'Hi3D pass 07',
    },
    prompts: [
      {
        t: 0,
        slug: 'KITCHEN',
        text: 'A small kitchen, one under-cabinet light, 4:12 on a microwave. Kettle cooling, a single cup, window still night. 28mm from the doorway, static. The rest of the flat is black behind the camera.',
      },
      {
        t: 5,
        slug: 'CLOCK',
        text: 'The microwave clock ticks to 4:13. Steam is already gone. A tap drips once. The light is slightly green, the cupboard faces slightly yellow. No hands enter.',
      },
      {
        t: 9,
        slug: 'WINDOW',
        text: 'Pan gently to the window over the sink. The street is a sodium smear and one parked car. The drip hits the steel again. Hold with the clock out of frame but the light unchanged.',
      },
    ],
  },
  {
    id: '12',
    title: 'The Crane That Never Swung',
    videoUrl: publicUrl('/videos/12.mp4'),
    metadata: {
      lens: '100mm',
      body: 'Panaflex',
      ratio: '2.39:1',
      fps: 24,
      gate: '4-perf',
      process: 'Hi3D pass 04',
    },
    prompts: [
      {
        t: 0,
        slug: 'YARD',
        text: 'A tower crane over a paused site, late afternoon, long shadows. The jib does not move. 100mm from across the street, compressing the mast against office windows. A hook hangs still.',
      },
      {
        t: 6,
        slug: 'HOOK',
        text: 'Tilt down the cable to the hook and a bundle of slings that never left the ground. Wind moves a strap and nothing else. No workers, no engine. The site fencing rattles once.',
      },
      {
        t: 12,
        slug: 'MAST',
        text: 'Return up the mast until the jib is a dark bar on a pale sky. It still has not swung. End when a passenger jet crosses far behind it, silent in the frame.',
      },
    ],
  },
  {
    id: '13',
    title: 'Wet Asphalt, No Cars',
    videoUrl: publicUrl('/videos/13.mp4'),
    metadata: {
      lens: '40mm',
      body: 'Arriflex 235',
      ratio: '2.39:1',
      fps: 24,
      gate: '4-perf',
      process: 'Hi3D plate',
    },
    prompts: [
      {
        t: 0,
        slug: 'ROAD',
        text: 'An empty two-lane road after rain, white line freshly bright, fields on both sides. Low camera, 40mm, the lens close to the asphalt so the reflection of the sky is a path. No cars for the whole shot.',
      },
      {
        t: 4,
        slug: 'LINE',
        text: 'A very slow creep forward along the white line. A puddle takes the cloud and gives it back broken. Telegraph poles tick past at the edge, never the subject.',
      },
      {
        t: 9.5,
        slug: 'STOP',
        text: 'Stop where the line has been patched with a darker tar snake. The reflection steadies. A bird crosses the sky in the puddle only. We never look up.',
      },
    ],
  },
  {
    id: '14',
    title: 'Archive Stair, Sublevel',
    videoUrl: publicUrl('/videos/14.mp4'),
    metadata: {
      lens: '25mm',
      body: 'Aaton XTR',
      ratio: '1.66:1',
      fps: 24,
      gate: '3-perf',
      process: 'Hi3D pass 03',
    },
    prompts: [
      {
        t: 0,
        slug: 'STAIR',
        text: 'A concrete stair below a municipal archive. Green exit sign, scuffed nosings, a handrail polished only in the middle. 25mm from the landing, looking down one flight. The air looks dry and slightly dusty in the sign light.',
      },
      {
        t: 4.5,
        slug: 'FLIGHT',
        text: 'Walk down with the camera at shoulder height, not a gimbal float, a human pace with a small bounce. A door at the bottom is shut, a small wired window, darkness beyond.',
      },
      {
        t: 10,
        slug: 'DOOR',
        text: 'Stop at the door. Through the glass, compact shelving and one work lamp left on, far away. No one at the lamp. The exit sign buzzes. Hold.',
      },
    ],
  },
  {
    id: '15',
    title: 'Wheat and Telephone Wire',
    videoUrl: publicUrl('/videos/15.mp4'),
    metadata: {
      lens: '50mm',
      body: 'Bolex H16',
      ratio: '1.37:1',
      fps: 24,
      gate: '16mm',
      process: 'Hi3D pass 01',
    },
    prompts: [
      {
        t: 0,
        slug: 'FIELD',
        text: 'Late wheat under a hard blue sky, a single telephone wire crossing the upper third. 50mm, 16mm, tripod. Wind moves the heads in a wide, slow pattern. No buildings.',
      },
      {
        t: 5,
        slug: 'WIRE',
        text: 'The wire is sharp, the field softer, then rack to a single head of wheat and leave the wire as a dark stroke. A grasshopper leaves one stem. The wind does not stop for the rack.',
      },
      {
        t: 10,
        slug: 'HEADS',
        text: 'Stay on the heads. The wire dips once as if something landed far down the line, then rises. We never see the bird. End with the wheat still working.',
      },
    ],
  },
  {
    id: '16',
    title: 'Hotel Corridor, Ice Machine',
    videoUrl: publicUrl('/videos/16.mp4'),
    metadata: {
      lens: '32mm',
      body: 'Arriflex 235',
      ratio: '1.85:1',
      fps: 24,
      gate: '3-perf',
      process: 'Hi3D pass 05',
    },
    prompts: [
      {
        t: 0,
        slug: 'CORRIDOR',
        text: 'A hotel corridor, carpet pattern dated, sconces at half. An ice machine alcove hums at the far end. 32mm, symmetrical, static. All doors shut, one tray with an untouched cup outside 214.',
      },
      {
        t: 5,
        slug: 'TRAY',
        text: 'A slow push toward the tray, then past it. The cup is cold enough to bead. No door opens. The ice machine grows louder only because we get closer.',
      },
      {
        t: 10.5,
        slug: 'ALCOVE',
        text: 'Arrive at the alcove. The machine’s ready-light is a small green point. A scoop hangs on a chain and turns a few degrees, then stops. Hold on the green light and the chain.',
      },
    ],
  },
  {
    id: '17',
    title: 'A Window Filmed From Inside',
    videoUrl: publicUrl('/videos/17.mp4'),
    metadata: {
      lens: '40mm',
      body: 'Arriflex 35 BL',
      ratio: '1.66:1',
      fps: 24,
      gate: '4-perf',
      process: 'Hi3D pass 02',
    },
    prompts: [
      {
        t: 0,
        slug: 'GLASS',
        text: 'Looking out from a dark room through a window that needs cleaning. The street is overexposed and ordinary: a bakery shutter, a bicycle, a person who does not look up. 40mm, static, the room’s darkness vignettes the glass naturally.',
      },
      {
        t: 4,
        slug: 'PASS',
        text: 'The person passes and is gone. The bicycle stays. A bus reflection crosses the pane and wipes the street, then the street returns. Focus on a smear on the glass, not on the bakery.',
      },
      {
        t: 9,
        slug: 'SMEAR',
        text: 'The smear holds a tiny inverted bakery. A fly crosses the pane and leaves. We never go outside. End when the shutter slats brighten because a cloud moved, not because anyone touched them.',
      },
    ],
  },
  {
    id: '18',
    title: 'Breakwater, Long Lens',
    videoUrl: publicUrl('/videos/18.mp4'),
    metadata: {
      lens: '135mm',
      body: 'Arriflex 235',
      ratio: '2.39:1',
      fps: 24,
      gate: '4-perf',
      process: 'Hi3D volume',
    },
    prompts: [
      {
        t: 0,
        slug: 'WALL',
        text: 'A concrete breakwater in a grey sea, shot from the beach on a 135mm so the blocks stack into a flat wall of spray. Static. Each wave hits and lifts a sheet of white that falls back into the same place.',
      },
      {
        t: 4.5,
        slug: 'SHEET',
        text: 'Time the cut of the spray so it almost fills the frame, then drops and shows the block joints again. No surfers, no boats. A buoy in the deep background bobs half a frame.',
      },
      {
        t: 9,
        slug: 'JOINT',
        text: 'After a wave, hold on the wet joints and the rust stains. The next wave is late. Let the wait be part of the shot. When it hits, do not reframe.',
      },
    ],
  },
  {
    id: '19',
    title: 'Switcher Bay',
    videoUrl: publicUrl('/videos/19.mp4'),
    metadata: {
      lens: '35mm',
      body: 'Sony BVW-400',
      ratio: '4:3',
      fps: 24,
      gate: 'video',
      process: 'Hi3D pass 06',
    },
    prompts: [
      {
        t: 0,
        slug: 'RACK',
        text: 'A dim machine room of a small broadcaster. Patchbays, a switcher with most buttons dark, two monitors showing color bars and a locked-off empty studio. 35mm, 4:3, the bars are the only saturated color.',
      },
      {
        t: 4,
        slug: 'BARS',
        text: 'The color bars hum. The studio monitor shows a stool and a cyc, no presenter. A button under a finger that never appears is already lit: preview, not program. Do not zoom into the UI. This is a room.',
      },
      {
        t: 9,
        slug: 'PROGRAM',
        text: 'Program cuts by itself from bars to the empty studio, then back to bars. No hand. The tally on the studio camera, visible small on the monitor, lights and dies. Hold on the bars.',
      },
    ],
  },
  {
    id: '20',
    title: 'Paper City, One Wind',
    videoUrl: publicUrl('/videos/20.mp4'),
    metadata: {
      lens: '28mm',
      body: 'Arriflex 235',
      ratio: '1.85:1',
      fps: 24,
      gate: '3-perf',
      process: 'Hi3D pass 08',
    },
    prompts: [
      {
        t: 0,
        slug: 'MODEL',
        text: 'A paper architectural model of a low city on a work table, one desk lamp, night outside the real window. 28mm, slightly above, the paper edges bright. No hands. A window is open somewhere: the paper trees shiver.',
      },
      {
        t: 5,
        slug: 'BLOCK',
        text: 'Move in along a paper street. A loose façade leans and does not fall. The lamp makes the streets too warm and the paper too white. The real window behind is a cold rectangle.',
      },
      {
        t: 10,
        slug: 'TREE',
        text: 'Stop on a paper tree whose trunk has split. The wind worries it. A shadow of a real blind crosses the whole model once, slowly, and leaves. The tree is still split.',
      },
    ],
  },
  {
    id: '21',
    title: 'The Monitor Left On',
    videoUrl: publicUrl('/videos/21.mp4'),
    metadata: {
      lens: '50mm',
      body: 'Aaton XTR',
      ratio: '4:3',
      fps: 24,
      gate: '3-perf',
      process: 'Hi3D pass 04',
    },
    prompts: [
      {
        t: 0,
        slug: 'SET',
        text: 'A living room at night, the only light a CRT television left on with no signal. Snow, soft, not harsh digital noise. 50mm from the sofa the owner is not sitting on. A blanket folded too neatly.',
      },
      {
        t: 4,
        slug: 'SNOW',
        text: 'The snow lights the opposite wall and a framed photograph we do not read. The channel does not change. A clock off-screen ticks, visible only if a glass on the table trembles, and it does, once.',
      },
      {
        t: 9,
        slug: 'GLASS',
        text: 'Closer, the CRT curve and the reflection of the dark sofa. No face in the glass. The snow rolls. End before any logo or menu can appear. The set stays on.',
      },
    ],
  },
  {
    id: '22',
    title: 'Northbound Freight',
    videoUrl: publicUrl('/videos/22.mp4'),
    metadata: {
      lens: '75mm',
      body: 'Eclair NPR',
      ratio: '2.39:1',
      fps: 24,
      gate: '3-perf',
      process: 'Hi3D pass 03',
    },
    prompts: [
      {
        t: 0,
        slug: 'WAIT',
        text: 'A field edge and a freight line, late day, golden but not pretty. 75mm looking along the rails so they vanish. We hear the train before we should see it: heat shimmer over the rails, nothing else.',
      },
      {
        t: 3.5,
        slug: 'PASS',
        text: 'The freight enters and takes the frame: containers, a graffitied box, a gap, another box. Do not pan to follow. Let the train wipe the picture. Between wagons, the far field flashes.',
      },
      {
        t: 9,
        slug: 'AFTER',
        text: 'The last wagon goes. The rails sing in the heat shimmer. A piece of straw turns on the ballast and stops. Hold the empty line until the light drops a stop.',
      },
    ],
  },
  {
    id: '23',
    title: 'Salt on the Lens',
    videoUrl: publicUrl('/videos/23.mp4'),
    metadata: {
      lens: '40mm',
      body: 'Arriflex 235',
      ratio: '1.85:1',
      fps: 24,
      gate: '4-perf',
      process: 'Hi3D pass 09',
    },
    prompts: [
      {
        t: 0,
        slug: 'SPRAY',
        text: 'On a headland path, the lens already has salt on it. Highlights bloom wrong, a soft veil on the left. 40mm handheld but disciplined, walking stopped. Sea below, a white navigation mark out of focus.',
      },
      {
        t: 4.5,
        slug: 'VEIL',
        text: 'Do not wipe the lens. Let the salt be the shot. A wave hits the rocks below and the veil thickens for a moment as spray finds the glass, then the same view returns, slightly worse.',
      },
      {
        t: 9.5,
        slug: 'MARK',
        text: 'Rack toward the navigation mark. It never quite sharpens, because the salt is on the glass not in the air. Give up the rack halfway and let both be soft. End there.',
      },
    ],
  },
  {
    id: '24',
    title: 'End of the Tape',
    videoUrl: publicUrl('/videos/24.mp4'),
    metadata: {
      lens: '32mm',
      body: 'Arriflex 235',
      ratio: '2.39:1',
      fps: 24,
      gate: '4-perf',
      process: 'Hi3D pass 04',
    },
    prompts: [
      {
        t: 0,
        slug: 'BENCH',
        text: 'A tape bench in a small post house. One Betacam cassette standing, the rest racked. A window with no view worth describing, only a brick wall. 32mm, static. The standing cassette is labeled 24.',
      },
      {
        t: 4,
        slug: 'LABEL',
        text: 'Push in until the handwritten label is almost readable and then stop short, so the number is clear and the title is not. A timecode display on a deck behind rolls and is not in focus.',
      },
      {
        t: 8.5,
        slug: 'RUNOUT',
        text: 'The picture begins to fail the way a tape fails: a soft flag of noise at the bottom, then the frame holds one more second of the cassette, then a calm white flash and black. No logo after the black.',
      },
    ],
  },
];

