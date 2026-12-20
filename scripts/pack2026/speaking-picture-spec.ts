// RR-480 round 3 · THE RECORDED SPEC for the 40 speaking pictures (20 × task 2 "one picture", 20 × task 3 "four pictures").
// For every picture (task 3: every panel) it lists what the drawing must show: element id → the words of the pack's own
// picture_description that ask for it. The gate (scripts/gates/rr480-speaking-art.ts) checks, for every task:
//   - each phrase below is found in that picture's (panel's) description, so the spec is tied to the prompt;
//   - the drawing has exactly these elements (data-el="<id>" inside the panel), no more, no fewer;
//   - every text the picture must carry (`texts`: the quoted signs, notes, screens and clock times of the description)
//     is drawn as text, word for word.
// It cannot judge whether a drawing LOOKS right; that was checked by eye on contact sheets (see the RR-480 report).
export type PanelSpec = { els: Record<string, string>; texts?: string[] };

export const PICTURE_SPEC: Record<string, PanelSpec[]> = {
  // ── task 2: one picture ────────────────────────────────────────────────────────────────────────
  "SP-S01-T2": [{ els: { man: "A man at home", phone: "holds a phone to his ear", box: "An opened delivery box", shirt: "the shirt's label", table: "on the table", laptop: "A laptop beside it" }, texts: ["L", "사이즈: M"] }],
  "SP-S02-T2": [{ els: { woman: "A woman sits at an office desk", desk: "office desk", documents: "piled with documents", clock: "the wall clock shows 6:40", phone: "She is calling on her phone", boss: "her boss's desk", bubble: "a speech bubble" }, texts: ["6:40", "이것만 끝내고 가요"] }],
  "SP-S03-T2": [{ els: { clock: "A clock shows 11:30 p.m.", woman: "A woman in pyjamas", door: "the neighbour's door", notes: "music notes come out of the door", man: "A young man opens the door looking surprised" }, texts: ["11:30"] }],
  "SP-S04-T2": [{ els: { student: "A student stands at the library loan desk", desk: "library loan desk", librarian: "the librarian", screen: "A screen behind the librarian", thought: "A thought bubble", book: "leaving a book", subwaySeat: "on a subway seat" }, texts: ["반납 예정일: 3월 15일"] }],
  "SP-S05-T2": [{ els: { man: "A man sits on a sofa", sofa: "on a sofa", shoes: "new white trainers", gift: "A gift box", card: "a birthday card", friend: "A friend sits opposite, smiling" } }],
  "SP-S06-T2": [{ els: { room: "A hot hotel room", woman: "a guest fans herself", brochure: "with a brochure", phone: "holds the room phone", remote: "The air-conditioner remote", thermometer: "a thermometer on the wall" }, texts: ["ERROR", "31°C"] }],
  "SP-S07-T2": [{ els: { man: "A man", scarf: "with a scarf around his neck", counter: "a pharmacy counter", pharmacist: "pharmacy counter", cough: "coughing into his elbow", thermometer: "a thermometer reading 37.8°C", throat: "a sore throat", nose: "a runny nose" }, texts: ["약국", "37.8°C"] }],
  "SP-S08-T2": [{ els: { woman: "A woman with a suitcase", suitcase: "with a suitcase", phone: "holding a phone", signs: "Signs read", man: "A man in a suit is passing by", station: "a busy subway station" }, texts: ["한빛 박물관", "1~4번 출구", "5~8번 출구"] }],
  "SP-S09-T2": [{ els: { counter: "At an electronics store counter", man: "a young man", earphones: "shows earphones", receipt: "a receipt dated a week ago", muted: "a crossed-out sound icon", clerk: "electronics store counter" }, texts: ["영수증", "일주일 전"] }],
  "SP-S10-T2": [{ els: { woman: "A woman at her desk", desk: "at her desk", phone: "holds a phone", calendar: "a calendar shows", crossed: "crossed out", card: "an appointment card" }, texts: ["화 10:00 치과 예약", "출장 – 부산", "밝은미소치과"] }],
  "SP-S11-T2": [{ els: { student: "A student with a mask", mask: "with a mask", door: "knocks on a professor's office door", note: "holding a doctor's note", desk: "On the professor's desk", paper: "a paper says" }, texts: ["보고서 제출 마감: 내일", "진단서"] }],
  "SP-S12-T2": [{ els: { woman: "a woman looks at a bowl", table: "At a restaurant table", bowl: "a bowl of spicy noodles", slip: "the order slip on the table", server: "A server stands by the table" }, texts: ["짜장면 1"] }],
  "SP-S13-T2": [{ els: { room: "In an office break room", man: "a man talks", woman: "a female colleague", cup: "holding a coffee cup", card: "A small map card" }, texts: ["새 집: 하늘마을 아파트 103동 1204호", "하늘역 3번 출구 도보 5분", "토 오후 6시"] }],
  "SP-S14-T2": [{ els: { man: "A man with a leg in a cast", cast: "a leg in a cast", sofa: "sits on a sofa", phone: "phoning", card: "A gym membership card" }, texts: ["튼튼 헬스클럽", "6개월 회원권", "(남은 기간 4개월)"] }],
  "SP-S15-T2": [{ els: { woman: "A woman kneels", box: "next to an opened box", plates: "broken plates are inside", corner: "the box's corner is crushed", slip: "A delivery slip" }, texts: ["운송장 번호 4821-7730"] }],
  "SP-S16-T2": [{ els: { train: "Inside a train", woman: "a young woman stands in the aisle", ticket: "holding a ticket", mother: "her mother sits at 8B", man: "a middle-aged man reading a newspaper", newspaper: "reading a newspaper", seat12A: "Seat 12A is by the window" }, texts: ["5호차 12A", "8B", "12A"] }],
  "SP-S17-T2": [{ els: { carPark: "In an apartment car park", clock: "at 8:10 a.m.", woman: "a woman in office clothes", car: "next to her car", otherCar: "another car is double-parked in front of it", card: "A card on the windshield shows a phone number" }, texts: ["8:10"] }],
  "SP-S18-T2": [{ els: { path: "On a riverside path", river: "riverside", man: "a man stands beside a public bike", bike: "a public bike", chain: "whose chain hangs loose", plate: "The bike's number plate", phone: "The app screen on his phone" }, texts: ["새솔 2045", "이용 시간 25분"] }],
  "SP-S19-T2": [{ els: { classroom: "After class", woman: "a woman approaches", man: "a male classmate", bag: "packing his bag", note: "A note in her hand" }, texts: ["경제학 원론 스터디", "화·목 오후 4시", "중앙도서관 세미나실 3"] }],
  "SP-S20-T2": [{ els: { window: "At a station office window", man: "a man gestures as he explains", staff: "station office window", thought: "Thought bubble", backpack: "a navy backpack", rack: "on the overhead rack of a train", clock: "a clock shows 7:42", sign: "a sign" }, texts: ["7:42", "2호선 외선 순환"] }],

  // ── task 3: four pictures (one spec per panel) ───────────────────────────────────────────────────
  "SP-S01-T3": [
    { els: { boy: "a boy, Minsu", girl: "his younger sister Jieun", sandwiches: "put sandwiches", basket: "into a picnic basket", window: "the sky outside the window is clear" }, texts: ["토요일"] },
    { els: { park: "At the park", clouds: "dark clouds", rain: "heavy rain suddenly falls", tree: "a big tree", boy: "the two run", girl: "the two run" } },
    { els: { home: "Back home", boy: "soaking wet", girl: "soaking wet", mother: "their mother smiles", towels: "hands them towels" } },
    { els: { mat: "spread a picnic mat", floor: "on the living-room floor", boy: "The two", girl: "The two", sandwiches: "eat sandwiches, laughing" } },
  ],
  "SP-S02-T3": [
    { els: { bus: "a crowded bus", junho: "A young man, Junho, sits", phone: "looking at his phone", grandmother: "An elderly woman", bags: "with heavy bags", crowd: "crowded" } },
    { els: { junho: "stands up and offers his seat", grandmother: "she smiles and sits", seat: "offers his seat" } },
    { els: { brake: "The bus brakes suddenly", bag: "her bag falls", oranges: "oranges roll on the floor", junho: "Junho picks them up", grandmother: "her bag" } },
    { els: { busStop: "At the bus stop", grandmother: "the woman gives Junho two oranges", oranges: "two oranges", junho: "he bows and smiles" } },
  ],
  "SP-S03-T3": [
    { els: { cafe: "Mina leaves a café", mina: "Mina leaves a café in a hurry", wallet: "her wallet lies on the café table", table: "the café table" }, texts: ["카페"] },
    { els: { bookshop: "At the bookshop counter", counter: "the bookshop counter", mina: "Mina searches her bag", bag: "searches her bag", clerk: "the clerk waits" }, texts: ["서점"] },
    { els: { cafe: "runs back to the café", mina: "Mina runs back", owner: "the café owner", wallet: "holding up the wallet" }, texts: ["카페"] },
    { els: { mina: "Mina thanks the owner", owner: "thanks the owner", card: "a thank-you card", cake: "a small cake box", counter: "on the counter", nextDay: "the next day" }, texts: ["다음 날", "감사합니다"] },
  ],
  "SP-S04-T3": [
    { els: { daeho: "Daeho, an office worker, sees a poster", poster: "a poster", excited: "looks excited" }, texts: ["마라톤 대회", "참가자 모집", "10km"] },
    { els: { daeho: "He jogs", river: "by the river", evening: "every evening", calendar: "a calendar shows days crossed out" } },
    { els: { daeho: "he is exhausted and holding his side", sign: "at the 8km sign", runner: "another runner encourages him" }, texts: ["8km"] },
    { els: { daeho: "He crosses the finish line, raising his arms", finish: "the finish line", family: "his family cheers" }, texts: ["FINISH"] },
  ],
  "SP-S05-T3": [
    { els: { girl: "A girl, Seoyeon, finds", bird: "a small injured bird", tree: "under a tree", school: "in the school yard" }, texts: ["학교"] },
    { els: { girl: "She carries it carefully", box: "in a box", bird: "carries it", teacher: "the science teacher" }, texts: ["과학실"] },
    { els: { girl: "she feeds it", teacher: "with the teacher's help", bird: "the bird's wing is bandaged", bandage: "bandaged", days: "Over several days" } },
    { els: { girl: "Seoyeon and her classmates", classmates: "her classmates", bird: "watch the bird fly away", garden: "from the school roof garden" } },
  ],
  "SP-S06-T3": [
    { els: { grandfather: "Grandfather looks confused", phone: "a new smartphone", yuna: "his granddaughter Yuna sits next to him", confused: "looks confused" } },
    { els: { yuna: "Yuna writes simple steps", notes: "on sticky notes", phone: "attaches them beside the phone" } },
    { els: { grandfather: "Alone at home, Grandfather follows the notes", notes: "follows the notes", phone: "makes a video call" } },
    { els: { screen: "On the screen", yuna: "Yuna is surprised and happy", grandfather: "Grandfather proudly shows a thumbs-up", thumb: "a thumbs-up" } },
  ],
  "SP-S07-T3": [
    { els: { hyunwoo: "Two flatmates, Hyunwoo and Taemin", taemin: "Hyunwoo and Taemin", sign: "read a sign" }, texts: ["아파트 요리 대회", "주제: 케이크"] },
    { els: { kitchen: "In the kitchen", oven: "from the oven", smoke: "smoke rises", cake: "the cake is burnt on top", hyunwoo: "In the kitchen", taemin: "In the kitchen" } },
    { els: { knife: "They cut off the burnt part", cake: "decorate the cake", fruit: "with fruit", cream: "and cream", hyunwoo: "They cut", taemin: "They cut" } },
    { els: { judges: "judges smile", certificate: "certificate", hyunwoo: "the boys receive", taemin: "the boys receive", cake: "At the contest" }, texts: ["아이디어상"] },
  ],
  "SP-S08-T3": [
    { els: { gate: "An open garden gate", dog: "the family dog, Bori, runs out", boy: "the boy, Jiho", groceries: "carries groceries in" } },
    { els: { boy: "Jiho and his mother", mother: "his mother", poster: "posters", photo: "with Bori's photo" }, texts: ["강아지를 찾습니다"] },
    { els: { evening: "The next evening", phone: "a phone rings", baker: "a bakery owner is calling" }, texts: ["빵집"] },
    { els: { bakery: "At the bakery", oven: "by the oven", dog: "Bori is sleeping", boy: "Jiho hugs him", baker: "gives the owner", fruit: "a box of fruit" }, texts: ["빵집"] },
  ],
  "SP-S09-T3": [
    { els: { sora: "Sora moves into a new apartment", boxes: "boxes everywhere", tired: "she looks tired" } },
    { els: { sora: "She bakes cookies", cookies: "bakes cookies", bags: "puts them in small bags", note: "with notes" }, texts: ["새로 이사 왔어요.", "잘 부탁드려요"] },
    { els: { sora: "She hangs the bags", bags: "hangs the bags", doors: "on neighbours' door handles" } },
    { els: { sora: "she finds", plant: "a pot plant", note: "a note", door: "at her door", later: "A week later" }, texts: ["환영해요!", "일주일 후"] },
  ],
  "SP-S10-T3": [
    { els: { busStop: "At a bus stop in the rain", rain: "in the rain", minjun: "Minjun has an umbrella", umbrella: "has an umbrella", woman: "an unknown woman next to him has none", bag: "covers her head with a bag" } },
    { els: { minjun: "Minjun shares his umbrella", woman: "with her", umbrella: "shares his umbrella", building: "the same office building" } },
    { els: { room: "In a meeting room", minjun: "Minjun is surprised", woman: "the woman is the new team leader", surprise: "is surprised" }, texts: ["새 팀장님"] },
    { els: { woman: "she returns a coffee to him", minjun: "to him", coffee: "a coffee", note: "with a note" }, texts: ["아침에 고마웠어요"] },
  ],
  "SP-S11-T3": [
    { els: { counter: "At the airport check-in counter", yujin: "Yujin opens her bag", bag: "opens her bag", shock: "looks shocked", noPassport: "her passport is not there" }, texts: ["체크인"] },
    { els: { yujin: "She calls her younger brother", brother: "her younger brother", phone: "She calls", passport: "he finds the passport", desk: "on her desk" } },
    { els: { brother: "Her brother rides a taxi", taxi: "rides a taxi", passport: "holding the passport", airport: "to the airport" }, texts: ["공항"] },
    { els: { yujin: "Yujin gets the passport", passport: "gets the passport", brother: "waves at her brother", departures: "goes through departures" }, texts: ["출국"] },
  ],
  "SP-S12-T3": [
    { els: { park: "In a park", father: "a father holds the back", bicycle: "a small bicycle", haeun: "his daughter Haeun rides nervously" } },
    { els: { haeun: "Haeun falls", knee: "her knee is scraped", bicycle: "falls", cry: "she cries" } },
    { els: { father: "The father puts a bandage on", bandage: "a bandage", phone: "shows her a video", video: "a video of himself falling as a child", haeun: "she laughs" } },
    { els: { haeun: "Haeun rides alone confidently", bicycle: "rides alone", father: "her father, behind her", clap: "claps" } },
  ],
  "SP-S13-T3": [
    { els: { beach: "a beach", bottles: "covered with plastic bottles", nets: "and nets", seojin: "Seojin sees", frown: "she frowns" } },
    { els: { seojin: "She posts", phone: "on a community app", post: "She posts" }, texts: ["토요일 아침 해변 청소 함께해요"] },
    { els: { neighbours: "about twenty neighbours", gloves: "with gloves", bags: "and bags", beach: "clean the beach together" } },
    { els: { beach: "The clean beach", sunset: "at sunset", group: "the group takes a photo", bags: "with the full rubbish bags" } },
  ],
  "SP-S14-T3": [
    { els: { doyun: "Doyun in a suit runs", passerby: "a passer-by's cup", cup: "a passer-by's cup", splash: "coffee from a passer-by's cup splashes onto his white shirt" }, texts: ["면접"] },
    { els: { restroom: "In the building restroom", doyun: "he tries to wipe the stain", stain: "it gets bigger", clock: "he looks at the clock: 9:50" }, texts: ["9:50"] },
    { els: { room: "In the interview room", doyun: "he honestly explains the stain", stain: "the stain", interviewers: "the interviewers smile" } },
    { els: { doyun: "Doyun reads a message", phone: "on his phone", message: "a message", jump: "jumps for joy", later: "A week later" }, texts: ["최종 합격을 축하드립니다", "일주일 후"] },
  ],
  "SP-S15-T3": [
    { els: { gahyun: "Gahyun visits her grandmother", grandmother: "her grandmother", countryside: "in the countryside", cabbages: "a big pile of napa cabbages", winter: "Early winter" } },
    { els: { gahyun: "Gahyun salts the cabbages", grandmother: "with her grandmother", cabbages: "salts the cabbages", sting: "her hands sting" } },
    { els: { family: "The family spreads seasoning", seasoning: "spreads seasoning", grandmother: "grandmother puts a piece of kimchi", gahyun: "into Gahyun's mouth", kimchi: "a piece of kimchi" } },
    { els: { city: "Back in the city", gahyun: "Gahyun opens a box", box: "a box of kimchi", note: "a note" }, texts: ["추운데 잘 챙겨 먹어라"] },
  ],
  "SP-S16-T3": [
    { els: { park: "At a crowded amusement park", siwoo: "a small boy, Siwoo", mother: "his mother's hand", seller: "a balloon seller", balloons: "a balloon seller" } },
    { els: { siwoo: "Siwoo looks around, alone and crying", crowd: "people pass by" } },
    { els: { staff: "A park staff member kneels down", siwoo: "talks to him", radio: "calls on a radio", announcement: "an announcement icon appears" } },
    { els: { info: "At the information centre", mother: "his mother runs in and hugs him", siwoo: "he holds a balloon", balloon: "a balloon given by the staff member", staff: "the staff member" }, texts: ["안내소"] },
  ],
  "SP-S17-T3": [
    { els: { elevator: "enters the elevator", taeyang: "Taeyang enters", button: "presses \"7\"" }, texts: ["7"] },
    { els: { office: "an office on the 7th floor", taeyang: "greets people", people: "they look puzzled", sign: "a sign says" }, texts: ["회계팀"] },
    { els: { employee: "A kind employee", taeyang: "walks him to the stairs", badge: "checks his badge", stairs: "to the stairs" }, texts: ["디자인팀 – 9층"] },
    { els: { team: "his new team welcomes him", taeyang: "On the 9th floor", employee: "the kind employee from the 7th floor", lunch: "have lunch together" }, texts: ["9층"] },
  ],
  "SP-S18-T3": [
    { els: { friends: "Three friends arrive", campsite: "at a mountain campsite", evening: "in the evening", tent: "unpack a tent" } },
    { els: { friends: "they look at each other in dismay", tent: "the tent poles", poles: "the tent poles are missing" } },
    { els: { family: "A family at the next site", tarp: "a spare tarp", rope: "and rope", shelter: "build a simple shelter", friends: "together they build" } },
    { els: { campfire: "around a campfire", group: "all of them sit", food: "sharing food", stars: "under the stars" } },
  ],
  "SP-S19-T3": [
    { els: { snow: "Heavy snow overnight", neighbour: "an elderly neighbour struggles", broom: "with a small broom", house: "in front of his house" } },
    { els: { jaehyun: "Jaehyun, a university student", window: "sees him from the window", shovel: "with a shovel" } },
    { els: { jaehyun: "Together they clear the path", neighbour: "Together they", path: "clear the path", others: "other neighbours join in" } },
    { els: { neighbour: "The elderly neighbour invites everyone in", tea: "hot citron tea", group: "they talk warmly", room: "in his living room" }, texts: ["유자차"] },
  ],
  "SP-S20-T3": [
    { els: { nari: "Nari texts her friend Bomi", phone: "texts", message: "autocorrect has changed it" }, texts: ["오늘 6시, 학교 앞 카페에서 봐!", "학교 앞 카페 말고 봐!"] },
    { els: { bomi: "Bomi reads it, confused", phone: "reads it", otherCafe: "a different café across the street", street: "across the street" } },
    { els: { nari: "Nari waits at the school café", watch: "checking her watch: 6:30", bomi: "both look annoyed", cafes: "at the school café" }, texts: ["6:30", "학교 앞 카페"] },
    { els: { nari: "They finally meet", bomi: "They finally meet", street: "on the street between the cafés", phone: "look at the message together", laugh: "burst out laughing" } },
  ],
};
