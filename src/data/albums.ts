import type { Album } from "@/types";

export const albums: Album[] = [
  {
    id: "pablo-honey",
    title: "Pablo Honey",
    year: 1993,
    folderName: "1993 - Pablo Honey -Album",
    trackCount: 12,
    coverPath: "/covers/pablo-honey.jpg",
    accentColor: "hsl(40, 60%, 45%)",
    accentColorRGB: "163, 122, 46",
    description:
      "Radiohead's raw, guitar-driven debut album, recorded when the band was still finding its voice. Dominated by the unexpected global hit 'Creep,' Pablo Honey captures the band's early Britpop-adjacent sound — angular guitars, youthful angst, and an energy that the band would soon transcend entirely. Though the album was commercially successful, the band has often expressed ambivalence about it, viewing it as a stepping stone to their more experimental future.",
    producer: "Sean Slade & Paul Q. Kolderie",
    label: "Parlophone / Capitol",
    recordedAt: "Chipping Norton Studios & RAK Studios, 1992",
    tracks: [
      {
        number: 1,
        title: "You",
        fileName: "01 - You [FLAC][862 kbps].flac",
        duration: "3:29",
        durationSeconds: 209,
        description:
          "An aggressive opener that showcases the band's early guitar-heavy sound, with Thom Yorke's vocals soaring over distorted riffs.",
        funFacts: [
          "Was one of the first songs the band ever wrote together",
          "The song was a staple of early live sets before the album was recorded",
        ],
      },
      {
        number: 2,
        title: "Creep",
        fileName: "02 - Creep [FLAC][891 kbps].flac",
        duration: "3:56",
        durationSeconds: 236,
        description:
          "The song that made Radiohead famous worldwide — a raw confession of self-loathing and alienation. Jonny Greenwood's violent guitar crunches before each chorus were originally intended to sabotage the song, which he considered too soft.",
        funFacts: [
          "Jonny Greenwood tried to ruin the song by adding harsh guitar stabs — they became the song's most iconic feature",
          "Initially flopped in the UK, then became a massive hit in the US and Israel",
          "The band grew to resent the song, refusing to play it live for years",
          "Settled a plagiarism lawsuit with The Hollies over similarities to 'The Air That I Breathe'",
        ],
        productionNotes:
          "Recorded at Chipping Norton Studios. The 'chunka-chunka' guitar is Jonny playing power chords through a heavily distorted amp.",
      },
      {
        number: 3,
        title: "How Do You?",
        fileName: "03 - How Do You [FLAC][955 kbps].flac",
        duration: "2:12",
        durationSeconds: 132,
        description:
          "A short burst of punk-influenced aggression — one of the band's most straightforward rock songs.",
      },
      {
        number: 4,
        title: "Stop Whispering",
        fileName: "04 - Stop Whispering [FLAC][877 kbps].flac",
        duration: "5:26",
        durationSeconds: 326,
        description:
          "An early anthem about breaking free from passivity, building from quiet verses to a soaring, defiant chorus.",
        funFacts: [
          "Was re-recorded as a single with a different mix by Chris Sheldon",
        ],
      },
      {
        number: 5,
        title: "Thinking About You",
        fileName: "05 - Thinking About You [FLAC][868 kbps].flac",
        duration: "2:41",
        durationSeconds: 161,
        description:
          "A tender, acoustic-driven love song — one of the few straightforwardly romantic tracks in the Radiohead catalog.",
      },
      {
        number: 6,
        title: "Anyone Can Play Guitar",
        fileName: "06 - Anyone Can Play Guitar [FLAC][957 kbps].flac",
        duration: "3:38",
        durationSeconds: 218,
        description:
          "An ironic take on rock star ambition and the desire for artistic freedom, with a memorable live performance at MTV Beach House where Thom jumped into a pool.",
        funFacts: [
          "The chaotic MTV Beach House performance became an iconic internet moment",
          "Thom Yorke said the song was about wanting to be like Michael Stipe of R.E.M.",
        ],
      },
      {
        number: 7,
        title: "Ripcord",
        fileName: "07 - Ripcord [FLAC][955 kbps].flac",
        duration: "3:10",
        durationSeconds: 190,
        description: "A driving, kinetic track about escape and free-falling through life.",
      },
      {
        number: 8,
        title: "Vegetable",
        fileName: "08 - Vegetable [FLAC][966 kbps].flac",
        duration: "3:13",
        durationSeconds: 193,
        description: "A self-deprecating song about feeling empty and disconnected, with jagged guitar work.",
      },
      {
        number: 9,
        title: "Prove Yourself",
        fileName: "09 - Prove Yourself [FLAC][869 kbps].flac",
        duration: "2:25",
        durationSeconds: 145,
        description:
          "One of the band's earliest singles, expressing anxiety about self-worth and the pressure to succeed.",
        funFacts: [
          "The repeated lyric 'I'm better off dead' was later seen as too simplistic by the band",
        ],
      },
      {
        number: 10,
        title: "I Can't",
        fileName: "10 - I Can’t [FLAC][964 kbps].flac",
        duration: "4:13",
        durationSeconds: 253,
        description: "A moody, mid-tempo track exploring frustration and emotional paralysis.",
      },
      {
        number: 11,
        title: "Lurgee",
        fileName: "11 - Lurgee [FLAC][916 kbps].flac",
        duration: "3:08",
        durationSeconds: 188,
        description:
          "Named after a fictional disease from The Goon Show, exploring toxic relationships and emotional contamination.",
      },
      {
        number: 12,
        title: "Blow Out",
        fileName: "12 - Blow Out [FLAC][955 kbps].flac",
        duration: "4:40",
        durationSeconds: 280,
        description:
          "The album closer — a sprawling, dynamic track that hints at the more ambitious songwriting to come. Features some of Jonny's most expressive early guitar work.",
        funFacts: [
          "Considered by many fans as a sign of the band's future artistic direction",
        ],
      },
    ],
  },
  {
    id: "the-bends",
    title: "The Bends",
    year: 1995,
    folderName: "1995 - The Bends -Album",
    trackCount: 12,
    coverPath: "/covers/the-bends.jpg",
    accentColor: "hsl(210, 40%, 50%)",
    accentColorRGB: "76, 114, 153",
    description:
      "The album where Radiohead proved they were far more than a one-hit wonder. The Bends is an emotionally intense alternative rock masterpiece, balancing anthemic guitar epics with tender introspection. Songs like 'Fake Plastic Trees' and 'Street Spirit' demonstrated a depth of songwriting that established the band as one of the most important acts of the 1990s. It was a critical and commercial triumph that set the stage for the seismic shift of OK Computer.",
    producer: "John Leckie",
    label: "Parlophone / Capitol",
    recordedAt: "RAK Studios, London, 1994–1995",
    tracks: [
      {
        number: 1,
        title: "Planet Telex",
        fileName: "01 - Planet Telex [FLAC][981 kbps].flac",
        duration: "4:19",
        durationSeconds: 259,
        description:
          "A dreamy, effects-laden opener recorded after the band got drunk in the studio. Thom sang the vocals lying on the studio floor.",
        funFacts: [
          "Thom was so drunk during recording that he sang lying flat on his back on the floor",
          "Originally titled 'Planet Xerox' but changed for legal reasons",
        ],
        productionNotes:
          "Features heavy use of Rhodes piano and tremolo effects. The dreamlike quality was partly accidental.",
      },
      {
        number: 2,
        title: "The Bends",
        fileName: "02 - The Bends [FLAC][988 kbps].flac",
        duration: "4:06",
        durationSeconds: 246,
        description:
          "The title track — a raw, cathartic blast about the physical and emotional pressure of fame and touring.",
      },
      {
        number: 3,
        title: "High and Dry",
        fileName: "03 - High and Dry [FLAC][975 kbps].flac",
        duration: "4:17",
        durationSeconds: 257,
        description:
          "A gentle, bittersweet acoustic ballad about wasted potential and regret. Despite being a hit single, the band has distanced themselves from it.",
        funFacts: [
          "Thom Yorke reportedly dislikes this song and rarely plays it live",
          "Was originally recorded during the Pablo Honey sessions",
        ],
      },
      {
        number: 4,
        title: "Fake Plastic Trees",
        fileName: "04 - Fake Plastic Trees [FLAC][864 kbps].flac",
        duration: "4:50",
        durationSeconds: 290,
        description:
          "A devastating ballad about artificiality and the exhaustion of modern life. Thom's vocal was recorded in one take after seeing Jeff Buckley perform live, and he wept afterward.",
        funFacts: [
          "Thom cried after recording his vocal in a single emotional take",
          "Inspired by a visit to a Canary Wharf shopping centre",
          "Influenced by Jeff Buckley's performance they'd attended that evening",
        ],
        productionNotes:
          "John Leckie captured the vocal in one take, sensing the emotional intensity. The acoustic guitar was recorded first, with the full band overdubbed.",
      },
      {
        number: 5,
        title: "Bones",
        fileName: "05 - Bones [FLAC][1006 kbps].flac",
        duration: "3:09",
        durationSeconds: 189,
        description:
          "A frenetic, guitar-driven track about physical anxiety and the fear of the body breaking down.",
      },
      {
        number: 6,
        title: "(Nice Dream)",
        fileName: "06 - (Nice Dream) [FLAC][966 kbps].flac",
        duration: "3:53",
        durationSeconds: 233,
        description:
          "A gentle, lullaby-like song about escapism and the comfort of dreams vs. harsh reality.",
      },
      {
        number: 7,
        title: "Just",
        fileName: "07 - Just [FLAC][1050 kbps].flac",
        duration: "3:54",
        durationSeconds: 234,
        description:
          "An explosive guitar workout — one of Jonny's most virtuosic performances. A song about a person whose behavior is driving others mad.",
        funFacts: [
          "The music video features a man lying on a sidewalk whose final explanation is deliberately subtitled in a way the viewer can't read",
          "The guitar riff was partly inspired by Jonny wanting to outdo Thom",
        ],
      },
      {
        number: 8,
        title: "My Iron Lung",
        fileName: "08 - My Iron Lung [FLAC][964 kbps].flac",
        duration: "4:36",
        durationSeconds: 276,
        description:
          "A meta-commentary on 'Creep' — the 'iron lung' that kept the band alive commercially but also trapped them. Alternates between quiet verses and explosive choruses.",
        funFacts: [
          "Directly references 'Creep' as both savior and prison",
          "The quiet-loud-quiet structure deliberately subverts expectations",
        ],
      },
      {
        number: 9,
        title: "Bullet Proof..I Wish I Was",
        fileName: "09 - Bullet Proof.I Wish I Was [FLAC][903 kbps].flac",
        duration: "3:28",
        durationSeconds: 208,
        description:
          "A fragile, ethereal ballad about vulnerability and the desire to be impervious to emotional pain.",
      },
      {
        number: 10,
        title: "Black Star",
        fileName: "10 - Black Star [FLAC][984 kbps].flac",
        duration: "4:07",
        durationSeconds: 247,
        description:
          "A melancholic love song with a gorgeous chorus — one of the band's most underrated tracks.",
      },
      {
        number: 11,
        title: "Sulk",
        fileName: "11 - Sulk [FLAC][1031 kbps].flac",
        duration: "3:42",
        durationSeconds: 222,
        description:
          "Inspired by the Hungerford massacre, a dark reflection on violence and its aftermath.",
        funFacts: [
          "References the 1987 Hungerford massacre in Berkshire, near where the band grew up",
        ],
      },
      {
        number: 12,
        title: "Street Spirit (Fade Out)",
        fileName: "12 - Street Spirit (Fade Out) [FLAC][871 kbps].flac",
        duration: "4:12",
        durationSeconds: 252,
        description:
          "One of Radiohead's most devastating songs — an arpeggio-driven masterpiece about mortality and the inevitability of death. Thom has called it the darkest song they've ever written.",
        funFacts: [
          "Thom Yorke called it 'one of the saddest songs I've ever heard. Genuinely.'",
          "The arpeggiated guitar pattern was inspired by R.E.M.",
          "Became the band's highest-charting UK single at the time",
        ],
      },
    ],
  },
  {
    id: "ok-computer",
    title: "OK Computer",
    year: 1997,
    folderName: "1997 - OK Computer -Album",
    trackCount: 12,
    coverPath: "/covers/ok-computer.jpg",
    accentColor: "hsl(190, 25%, 55%)",
    accentColorRGB: "109, 155, 163",
    description:
      "Widely regarded as one of the greatest albums of all time. OK Computer is a prophetic meditation on modern alienation, technology, transport, and the anxieties of the information age — recorded years before smartphones and social media. Blending alternative rock with ambient textures, orchestral arrangements, and electronic experimentation, it redefined what a rock album could be. The album was recorded in the mansion of actress Jane Seymour, lending it an eerie, expansive atmosphere.",
    producer: "Nigel Godrich & Radiohead",
    label: "Parlophone / Capitol",
    recordedAt: "St Catherine's Court, Bath & Canned Applause Studios, 1996–1997",
    tracks: [
      {
        number: 1,
        title: "Airbag",
        fileName: "01 - Airbag [FLAC][991 kbps].flac",
        duration: "4:44",
        durationSeconds: 284,
        description:
          "A triumphant opener about surviving a car crash — rebirth through technology. The stuttering drum loop was created by cutting up Phil Selway's drumming on tape.",
        funFacts: [
          "The drum pattern was created by physically cutting tape into pieces and rearranging them",
          "Inspired by the idea that 'in the nineties, an airbag saved my life'",
          "Features a DJ Shadow-influenced looped rhythm",
        ],
        productionNotes:
          "Nigel Godrich's first production with the band. Recorded at St Catherine's Court, Jane Seymour's mansion.",
      },
      {
        number: 2,
        title: "Paranoid Android",
        fileName: "02 - Paranoid Android [FLAC][992 kbps].flac",
        duration: "6:23",
        durationSeconds: 383,
        description:
          "A six-minute, multi-part epic — Radiohead's 'Bohemian Rhapsody.' Shifts between gentle acoustic passages, manic guitar attacks, and an angelic choir section. Inspired by an unsettling night out in Los Angeles.",
        funFacts: [
          "Originally over 14 minutes long before being edited down",
          "Named after Marvin the Paranoid Android from The Hitchhiker's Guide to the Galaxy",
          "The bar scene that inspired it involved seeing someone's eyes 'go black'",
          "Released as a single despite being over 6 minutes — and became a hit",
        ],
        productionNotes:
          "Spliced together from three separate songs. The acoustic section, distorted middle, and rain-down finale were originally independent pieces.",
      },
      {
        number: 3,
        title: "Subterranean Homesick Alien",
        fileName: "03 - Subterranean Homesick Alien [FLAC][951 kbps].flac",
        duration: "4:27",
        durationSeconds: 267,
        description:
          "A dreamy, spacious song about feeling like an alien observer on Earth, watching human behavior from above. The title references Bob Dylan.",
        funFacts: [
          "Title is a play on Bob Dylan's 'Subterranean Homesick Blues'",
          "Inspired by Miles Davis's 'Bitches Brew' — the band wanted a similar jazzy, floating feel",
        ],
      },
      {
        number: 4,
        title: "Exit Music (For a Film)",
        fileName: "04 - Exit Music (for a Film) [FLAC][822 kbps].flac",
        duration: "4:24",
        durationSeconds: 264,
        description:
          "Written for Baz Luhrmann's Romeo + Juliet. A hauntingly quiet acoustic ballad that builds to a terrifying, distorted climax. One of the band's most emotionally intense songs.",
        funFacts: [
          "Written specifically for the Baz Luhrmann film Romeo + Juliet",
          "Recorded in the stone hallway of St Catherine's Court for natural reverb",
          "The choir-like vocal ending was created using a Mellotron",
        ],
        productionNotes:
          "Thom recorded his vocal in the stone entrance hall of St Catherine's Court at 3 AM to capture the natural acoustic reverb.",
      },
      {
        number: 5,
        title: "Let Down",
        fileName: "05 - Let Down [FLAC][992 kbps].flac",
        duration: "4:59",
        durationSeconds: 299,
        description:
          "An expansive, shimmering song about transport, disappointment, and moments of transcendence. Features interlocking guitar arpeggios in different time signatures.",
        funFacts: [
          "Recorded at 3 AM in the ballroom of St Catherine's Court",
          "Considered by many fans as the most underrated Radiohead song",
          "The overlapping guitar parts are in different time signatures",
        ],
      },
      {
        number: 6,
        title: "Karma Police",
        fileName: "06 - Karma Police [FLAC][964 kbps].flac",
        duration: "4:21",
        durationSeconds: 261,
        description:
          "An instant classic — a darkly humorous song about social conformity and judgment. 'This is what you get when you mess with us.' The piano-driven melody channels The Beatles.",
        funFacts: [
          "The phrase 'Karma Police' was an in-joke the band used when someone was being difficult",
          "The piano chord sequence deliberately echoes 'Sexy Sadie' by The Beatles",
          "The music video features a man being chased by a car on a road",
        ],
      },
      {
        number: 7,
        title: "Fitter Happier",
        fileName: "07 - Fitter Happier [FLAC][760 kbps].flac",
        duration: "1:57",
        durationSeconds: 117,
        description:
          "Not a song but a spoken-word piece delivered by a Macintosh text-to-speech voice, listing modern self-improvement mantras that become increasingly dystopian. The emotional center of the album.",
        funFacts: [
          "Spoken by the Macintosh SimpleText program, not a human",
          "Thom considers it the most important track on the album",
          "Was placed at the center of the tracklist deliberately as the album's emotional core",
        ],
      },
      {
        number: 8,
        title: "Electioneering",
        fileName: "08 - Electioneering [FLAC][1009 kbps].flac",
        duration: "3:50",
        durationSeconds: 230,
        description:
          "The album's most aggressive track — a furious guitar-driven attack on political corruption and corporate manipulation.",
        funFacts: [
          "Influenced by Noam Chomsky's political writings",
          "The most conventional rock song on the album, deliberately placed after 'Fitter Happier' as a jolt",
        ],
      },
      {
        number: 9,
        title: "Climbing Up the Walls",
        fileName: "09 - Climbing Up the Walls [FLAC][916 kbps].flac",
        duration: "4:45",
        durationSeconds: 285,
        description:
          "A terrifying, claustrophobic track inspired by Thom's time working in a mental hospital. The strings were recorded with 16 violinists each playing a different note simultaneously.",
        funFacts: [
          "Inspired by Thom's experience working night shifts in a mental health hospital",
          "The climactic string section features 16 violinists playing random notes",
          "One of the band's darkest and most unsettling compositions",
        ],
      },
      {
        number: 10,
        title: "No Surprises",
        fileName: "10 - No Surprises [FLAC][891 kbps].flac",
        duration: "3:48",
        durationSeconds: 228,
        description:
          "A deceptively gentle lullaby about suburban despair and the desire to escape — or give up entirely. The glockenspiel melody is hauntingly beautiful.",
        funFacts: [
          "The music video shows Thom's head slowly submerging in water in a single take",
          "Written as early as the Bends sessions but not completed until OK Computer",
          "The glockenspiel part was inspired by 'Peg' by Steely Dan",
        ],
      },
      {
        number: 11,
        title: "Lucky",
        fileName: "11 - Lucky [FLAC][873 kbps].flac",
        duration: "4:19",
        durationSeconds: 259,
        description:
          "A soaring, guitar-driven track about surviving disaster. Originally recorded for the War Child charity album 'Help' in a single session.",
        funFacts: [
          "Recorded in just 5 hours for the War Child 'Help' album in 1995",
          "The guitar tone was partly achieved by accident through equipment malfunction",
          "One of the first songs that pointed toward OK Computer's sound",
        ],
      },
      {
        number: 12,
        title: "The Tourist",
        fileName: "12 - The Tourist [FLAC][894 kbps].flac",
        duration: "5:24",
        durationSeconds: 324,
        description:
          "A slow-building closer written by Jonny Greenwood while watching tourists frantically rushing through France. A plea to slow down and pay attention.",
        funFacts: [
          "Written by Jonny Greenwood, one of the few non-Thom compositions",
          "Inspired by watching tourists rush past beautiful scenery in Prague",
          "Ends with a single bell chime — one of music's most famous final notes",
        ],
      },
    ],
  },
  {
    id: "kid-a",
    title: "Kid A",
    year: 2000,
    folderName: "2000 - Kid A -Album",
    trackCount: 10,
    coverPath: "/covers/kid-a.jpg",
    accentColor: "hsl(200, 50%, 55%)",
    accentColorRGB: "69, 148, 194",
    description:
      "The album that divided fans and redefined Radiohead forever. After the pressure of OK Computer, the band retreated and dismantled their sound entirely, embracing electronic music, jazz, and avant-garde composition. Kid A was a commercial gamble — no singles, no music videos, cryptic artwork — yet it debuted at #1 worldwide. It is now considered one of the most important and influential albums of the 21st century, predicting the digital fragmentation of modern life.",
    producer: "Nigel Godrich & Radiohead",
    label: "Parlophone / Capitol",
    recordedAt:
      "Studios in Paris, Copenhagen, Gloucestershire & Oxford, 1999–2000",
    tracks: [
      {
        number: 1,
        title: "Everything in Its Right Place",
        fileName: "01 - Everything in Its Right Place [FLAC][847 kbps].flac",
        duration: "4:11",
        durationSeconds: 251,
        description:
          "The album's stunning, disorienting opener — built entirely from manipulated vocal loops and electric piano. A meditation on order and disorder.",
        funFacts: [
          "Built primarily from a Prophet-5 synthesizer and vocal loops",
          "The vocal mutations were created using a Korg Kaoss Pad in real-time",
          "Thom wrote it on piano after a particularly bad day",
        ],
      },
      {
        number: 2,
        title: "Kid A",
        fileName: "02 - Kid A [FLAC][797 kbps].flac",
        duration: "4:44",
        durationSeconds: 284,
        description:
          "The enigmatic title track — Thom's voice is processed beyond recognition through an Ondes Martenot and vocoder, creating an eerie lullaby from a digital wasteland.",
        funFacts: [
          "The vocal is processed through multiple effects making the lyrics almost unintelligible",
          "Features the Ondes Martenot, a rare early electronic instrument",
          "The title may reference the first human clone",
        ],
      },
      {
        number: 3,
        title: "The National Anthem",
        fileName: "03 - The National Anthem [FLAC][918 kbps].flac",
        duration: "5:51",
        durationSeconds: 351,
        description:
          "A thunderous bass-driven track that dissolves into free-jazz chaos. The brass section was instructed to improvise with 'no rules.'",
        funFacts: [
          "The bass riff was written when Thom was 16 years old",
          "The horn section was told to play 'whatever they wanted' over the groove",
          "Inspired by Charles Mingus's approach to controlled chaos",
        ],
      },
      {
        number: 4,
        title: "How to Disappear Completely",
        fileName: "04 - How to Disappear Completely [FLAC][887 kbps].flac",
        duration: "5:55",
        durationSeconds: 355,
        description:
          "One of the most beautiful and devastating songs Radiohead ever wrote. A dissociative mantra: 'I'm not here, this isn't happening.' Written during the band's grueling OK Computer tour.",
        funFacts: [
          "Michael Stipe of R.E.M. advised Thom to cope with touring stress by repeating 'I'm not here, this isn't happening'",
          "The string arrangement was influenced by Penderecki's atonal compositions",
          "Considered by many to be the band's single greatest achievement",
        ],
      },
      {
        number: 5,
        title: "Treefingers",
        fileName: "05 - Treefingers [FLAC][596 kbps].flac",
        duration: "3:42",
        durationSeconds: 222,
        description:
          "A pure ambient piece — Ed O'Brien's guitar loops slowed, reversed, and layered into a luminous soundscape.",
        funFacts: [
          "Created entirely from Ed O'Brien's guitar, processed and manipulated",
          "Inspired by Brian Eno's ambient work",
        ],
      },
      {
        number: 6,
        title: "Optimistic",
        fileName: "06 - Optimistic [FLAC][903 kbps].flac",
        duration: "5:15",
        durationSeconds: 315,
        description:
          "The album's most 'traditional' guitar track — an ironic anthem about trying to survive in a world of Darwinian competition.",
        funFacts: [
          "One of the few guitar-driven songs on the album",
          "The title is deliberately ironic given the bleak lyrics",
        ],
      },
      {
        number: 7,
        title: "In Limbo",
        fileName: "07 - In Limbo [FLAC][925 kbps].flac",
        duration: "3:31",
        durationSeconds: 211,
        description:
          "A swirling, disorienting track built on interlocking guitar patterns — a musical representation of being lost and adrift.",
      },
      {
        number: 8,
        title: "Idioteque",
        fileName: "08 - Idioteque [FLAC][1005 kbps].flac",
        duration: "5:09",
        durationSeconds: 309,
        description:
          "A frantic electronic dance track about climate catastrophe and the end of the world. Built from samples of early computer music. One of the band's most iconic live songs.",
        funFacts: [
          "Built from a sample of Paul Lansky's 1973 computer music piece 'mild und leise'",
          "Also samples Arthur Kreiger's 'Short Piece'",
          "Became one of the band's most electrifying live performances",
          "Thom's frantic dancing during live performances became iconic",
        ],
      },
      {
        number: 9,
        title: "Morning Bell",
        fileName: "09 - Morning Bell [FLAC][864 kbps].flac",
        duration: "4:35",
        durationSeconds: 275,
        description:
          "A ghostly track in 5/4 time about divorce and separation — 'Cut the kids in half.'",
        funFacts: [
          "Written in 5/4 time signature",
          "A different version appears on Amnesiac, recorded during the same sessions",
        ],
      },
      {
        number: 10,
        title: "Motion Picture Soundtrack",
        fileName: "10 - Motion Picture Soundtrack [FLAC][447 kbps].flac",
        duration: "3:20",
        durationSeconds: 200,
        description:
          "A heartbreaking farewell built on a pump organ and harp. A song about loss and the desire for a beautiful ending. Contains a hidden track of ambient noise after a period of silence.",
        funFacts: [
          "The pump organ used was a vintage harmonium",
          "Contains a hidden track after several minutes of silence",
          "Written when Thom was 16 — one of their oldest songs",
          "The harp arrangement adds an angelic, ethereal quality",
        ],
      },
    ],
  },
  {
    id: "amnesiac",
    title: "Amnesiac",
    year: 2001,
    folderName: "2001 - Amnesiac -Album",
    trackCount: 26,
    coverPath: "/covers/amnesiac.jpg",
    accentColor: "hsl(0, 60%, 40%)",
    accentColorRGB: "163, 41, 41",
    description:
      "Recorded during the same sessions as Kid A but released as its dark twin, Amnesiac is a labyrinthine, jazz-inflected album that explores memory, mythology, and dread. Where Kid A felt like a frozen landscape, Amnesiac is a fevered dream — warmer, more organic, but equally unsettling. The artwork featured a weeping minotaur, and the album was presented as a hidden library of lost recordings.",
    producer: "Nigel Godrich & Radiohead",
    label: "Parlophone / Capitol",
    recordedAt:
      "Studios in Paris, Copenhagen, Gloucestershire & Oxford, 1999–2000",
    tracks: [
      {
        number: 1,
        title: "Packt Like Sardines in a Crushd Tin Box",
        fileName: "0101 - Packt Like Sardines in a Crushd Tin Box [FLAC][837 kbps].flac",
        duration: "4:00",
        durationSeconds: 240,
        description:
          "An electronic mantra built on sequenced beats and Thom's processed vocals. A song about patience and acceptance: 'I'm a reasonable man, get off my case.'",
      },
      {
        number: 2,
        title: "Pyramid Song",
        fileName: "0102 - Pyramid Song [FLAC][857 kbps].flac",
        duration: "4:49",
        durationSeconds: 289,
        description:
          "One of Radiohead's most profound and beautiful compositions — a meditation on death, the afterlife, and transcendence. The unusual piano rhythm creates a floating, timeless quality.",
        funFacts: [
          "Inspired by Egyptian mythology and a painting by Gauguin",
          "The rhythm is in a time signature that listeners constantly debate",
          "The strings were arranged by Jonny Greenwood",
          "Considered one of the greatest songs of the 2000s",
        ],
      },
      {
        number: 3,
        title: "Pulk/Pull Revolving Doors",
        fileName: "0103 - Pulk+Pull Revolving Doors [FLAC][881 kbps].flac",
        duration: "4:07",
        durationSeconds: 247,
        description:
          "An industrial, distorted electronic track — Thom's voice is warped into an unrecognizable rhythmic pulse beneath crunching beats.",
      },
      {
        number: 4,
        title: "You and Whose Army?",
        fileName: "0104 - You and Whose Army [FLAC][782 kbps].flac",
        duration: "3:11",
        durationSeconds: 191,
        description:
          "A quiet, menacing challenge to Tony Blair's government, building from intimate close-miked vocals to a triumphant crescendo.",
        funFacts: [
          "Directed at Tony Blair and the political establishment",
          "The close-miked vocal was inspired by the Ink Spots' 1930s recordings",
          "Builds from a whisper to a full band climax",
        ],
      },
      {
        number: 5,
        title: "I Might Be Wrong",
        fileName: "0105 - I Might Be Wrong [FLAC][833 kbps].flac",
        duration: "4:54",
        durationSeconds: 294,
        description:
          "A propulsive, guitar-driven track with an infectious riff — one of the album's most accessible moments.",
      },
      {
        number: 6,
        title: "Knives Out",
        fileName: "0106 - Knives Out [FLAC][1023 kbps].flac",
        duration: "4:15",
        durationSeconds: 255,
        description:
          "A darkly catchy guitar song about cannibalism and consumption. The interlocking guitar parts took 373 days to perfect.",
        funFacts: [
          "Reportedly took 373 days to record to the band's satisfaction",
          "Features three interlocking guitar parts",
          "The title is a reference to the phrase meaning revealing hidden threats",
        ],
      },
      {
        number: 7,
        title: "Morning Bell/Amnesiac",
        fileName: "0107 - Morning Bell+Amnesiac [FLAC][969 kbps].flac",
        duration: "3:14",
        durationSeconds: 194,
        description:
          "A dramatically different version of the Kid A track — slower, eerier, with a music box quality that makes it even more disturbing.",
        funFacts: [
          "A completely different arrangement of the Kid A version",
          "Has a slower, more haunting quality",
        ],
      },
      {
        number: 8,
        title: "Dollars and Cents",
        fileName: "0108 - Dollars + Cents [FLAC][998 kbps].flac",
        duration: "4:52",
        durationSeconds: 292,
        description:
          "A jazz-influenced, rhythmically complex track featuring lush string arrangements and paranoid lyrics about economic violence.",
      },
      {
        number: 9,
        title: "Hunting Bears",
        fileName: "0109 - Hunting Bears [FLAC][697 kbps].flac",
        duration: "2:01",
        durationSeconds: 121,
        description:
          "A short, spectral guitar instrumental — Jonny's electric guitar processed through effects to create an eerie ambient miniature.",
      },
      {
        number: 10,
        title: "Like Spinning Plates",
        fileName: "0110 - Like Spinning Plates [FLAC][852 kbps].flac",
        duration: "3:57",
        durationSeconds: 237,
        description:
          "Created by playing a song backwards, then learning to sing the reversed melody forwards. An eerie, haunting achievement in audio manipulation.",
        funFacts: [
          "The backing track is a reversed version of another song played backwards",
          "Thom learned to sing the reversed melody forward — a mind-bending technique",
          "The live piano version became a fan favorite",
        ],
      },
      {
        number: 11,
        title: "Life in a Glasshouse",
        fileName: "0111 - Life in a Glasshouse [FLAC][862 kbps].flac",
        duration: "4:34",
        durationSeconds: 274,
        description:
          "A jazz funeral march featuring Humphrey Lyttelton's band. A song about media scrutiny and the loss of privacy, closing the album with warm, organic instrumentation.",
        funFacts: [
          "Features legendary jazz musician Humphrey Lyttelton and his band",
          "Inspired by the media intrusion into the band's personal lives",
          "The New Orleans jazz style was deliberately chosen as a 'funeral' for privacy",
        ],
      },
      // Second disc of the collection
      {
        number: 12,
        title: "The Amazing Sounds of Orgy",
        fileName: "0201 - The Amazing Sounds of Orgy [FLAC][837 kbps].flac",
        duration: "3:38",
        durationSeconds: 218,
      },
      {
        number: 13,
        title: "Trans-Atlantic Drawl",
        fileName: "0202 - Trans‐Atlantic Drawl [FLAC][882 kbps].flac",
        duration: "3:01",
        durationSeconds: 181,
      },
      {
        number: 14,
        title: "Fast-Track",
        fileName: "0203 - Fast‐Track [FLAC][887 kbps].flac",
        duration: "3:17",
        durationSeconds: 197,
      },
      {
        number: 15,
        title: "Kinetic",
        fileName: "0204 - Kinetic [FLAC][868 kbps].flac",
        duration: "4:06",
        durationSeconds: 246,
      },
      {
        number: 16,
        title: "Worrywort",
        fileName: "0205 - Worrywort [FLAC][886 kbps].flac",
        duration: "4:37",
        durationSeconds: 277,
      },
      {
        number: 17,
        title: "Fog",
        fileName: "0206 - Fog [FLAC][829 kbps].flac",
        duration: "4:04",
        durationSeconds: 244,
      },
      {
        number: 18,
        title: "Cuttooth",
        fileName: "0207 - Cuttooth [FLAC][948 kbps].flac",
        duration: "5:23",
        durationSeconds: 323,
      },
      {
        number: 19,
        title: "Life in a Glasshouse (full length version)",
        fileName: "0208 - Life in a Glasshouse (full length version) [FLAC][845 kbps].flac",
        duration: "5:08",
        durationSeconds: 308,
      },
      {
        number: 20,
        title: "You and Whose Army? (live)",
        fileName: "0209 - You and Whose Army! (live) [FLAC][779 kbps].flac",
        duration: "3:18",
        durationSeconds: 198,
      },
      {
        number: 21,
        title: "Packt Like Sardines in a Crushd Tin Box (live)",
        fileName: "0210 - Packt Like Sardines in a Crushd Tin Box (live) [FLAC][983 kbps].flac",
        duration: "3:04",
        durationSeconds: 184,
      },
      {
        number: 22,
        title: "Dollars and Cents (live)",
        fileName: "0211 - Dollars + Cents (live) [FLAC][962 kbps].flac",
        duration: "4:41",
        durationSeconds: 281,
      },
      {
        number: 23,
        title: "I Might Be Wrong (live)",
        fileName: "0212 - I Might Be Wrong (live) [FLAC][954 kbps].flac",
        duration: "4:55",
        durationSeconds: 295,
      },
      {
        number: 24,
        title: "Knives Out (live)",
        fileName: "0213 - Knives Out (live) [FLAC][917 kbps].flac",
        duration: "4:23",
        durationSeconds: 263,
      },
      {
        number: 25,
        title: "Pyramid Song (live)",
        fileName: "0214 - Pyramid Song (live) [FLAC][790 kbps].flac",
        duration: "5:07",
        durationSeconds: 307,
      },
      {
        number: 26,
        title: "Like Spinning Plates (live)",
        fileName: "0215 - Like Spinning Plates (live) [FLAC][771 kbps].flac",
        duration: "3:52",
        durationSeconds: 232,
      },
    ],
  },
  {
    id: "hail-to-the-thief",
    title: "Hail to the Thief",
    year: 2003,
    folderName: "2003 - Hail to the Thief -Album",
    trackCount: 14,
    coverPath: "/covers/hail-to-the-thief.jpg",
    accentColor: "hsl(50, 70%, 55%)",
    accentColorRGB: "214, 194, 42",
    description:
      "Radiohead's longest and most politically charged album, born from the anxiety of the War on Terror and the disputed 2000 US election. Hail to the Thief merges the electronic experimentation of Kid A/Amnesiac with the guitar intensity of their earlier work, creating a sprawling, paranoid soundscape. Recorded quickly and spontaneously in two weeks, it has a raw, live energy that distinguishes it from its predecessors.",
    producer: "Nigel Godrich & Radiohead",
    label: "Parlophone / Capitol",
    recordedAt: "Ocean Way Recording, Los Angeles, 2002–2003",
    tracks: [
      {
        number: 1,
        title: "2 + 2 = 5",
        fileName: "01 - 2 + 2 = 5 [FLAC][942 kbps].flac",
        duration: "3:19",
        durationSeconds: 199,
        description:
          "A searing opener referencing George Orwell's 1984 — the acceptance of state lies. Starts quietly before exploding into furious guitar assault.",
        funFacts: [
          "Title directly references George Orwell's 1984",
          "The subtitle is 'The Lukewarm' — referencing Dante's Inferno",
          "Was the album's lead single",
        ],
      },
      {
        number: 2,
        title: "Sit Down. Stand Up.",
        fileName: "02 - Sit Down, Stand Up [FLAC][919 kbps].flac",
        duration: "4:19",
        durationSeconds: 259,
        description:
          "A slow-burning track that builds to a maniacal climax of 'the raindrops' repeated over driving electronic beats.",
      },
      {
        number: 3,
        title: "Sail to the Moon",
        fileName: "03 - Sail to the Moon [FLAC][796 kbps].flac",
        duration: "4:18",
        durationSeconds: 258,
        description:
          "A tender, piano-driven lullaby written for Thom's newborn son — a wish for a better world. One of the album's most beautiful moments.",
        funFacts: [
          "Written for Thom Yorke's son Noah",
          "The subtitle 'Brush the Cobwebs Out of the Sky' is a reference to a children's story",
        ],
      },
      {
        number: 4,
        title: "Backdrifts",
        fileName: "04 - Backdrifts [FLAC][933 kbps].flac",
        duration: "5:22",
        durationSeconds: 322,
        description:
          "A pulsing electronic track about regression and political manipulation, driven by sequenced synths and glitchy beats.",
      },
      {
        number: 5,
        title: "Go to Sleep",
        fileName: "05 - Go to Sleep [FLAC][1033 kbps].flac",
        duration: "3:21",
        durationSeconds: 201,
        description:
          "A folk-rock influenced track with a memorable acoustic riff that explodes into angular Jonny Greenwood guitar chaos.",
      },
      {
        number: 6,
        title: "Where I End and You Begin",
        fileName: "06 - Where I End and You Begin [FLAC][933 kbps].flac",
        duration: "4:29",
        durationSeconds: 269,
        description:
          "A driving, bass-heavy track about boundaries between self and other — love, politics, identity all blurred together.",
        funFacts: [
          "The subtitle is 'The Sky Is Falling In'",
          "Features one of Colin Greenwood's most prominent bass lines",
        ],
      },
      {
        number: 7,
        title: "We Suck Young Blood",
        fileName: "07 - We Suck Young Blood [FLAC][824 kbps].flac",
        duration: "4:56",
        durationSeconds: 296,
        description:
          "A slow, vampiric dirge about the entertainment industry's exploitation of youth — complete with handclaps recorded at funeral pace.",
      },
      {
        number: 8,
        title: "The Gloaming",
        fileName: "08 - The Gloaming [FLAC][927 kbps].flac",
        duration: "3:32",
        durationSeconds: 212,
        description:
          "An ominous electronic track built on glitchy beats — 'gloaming' means twilight. A song about the gathering darkness of political extremism.",
        funFacts: [
          "'Gloaming' is an old English word for twilight/dusk",
          "Became a controversial live staple — fans called its regular setlist appearances 'The Gloaming era'",
        ],
      },
      {
        number: 9,
        title: "There, There",
        fileName: "09 - There There [FLAC][894 kbps].flac",
        duration: "5:25",
        durationSeconds: 325,
        description:
          "The album's centerpiece — a propulsive, multi-layered epic that builds from tribal drums to a transcendent guitar finale. One of the band's finest moments.",
        funFacts: [
          "The subtitle is 'The Boney King of Nowhere'",
          "Features three drummers: Phil, Thom, and Jonny",
          "The music video is an animated fairy tale directed by Chris Hopewell",
          "Widely considered the album's best track",
        ],
      },
      {
        number: 10,
        title: "I Will",
        fileName: "10 - I Will [FLAC][749 kbps].flac",
        duration: "1:59",
        durationSeconds: 119,
        description:
          "A devastating three-part vocal harmony about protecting children from violence. One of the shortest and most powerful songs in the catalog.",
        funFacts: [
          "Written about the bombing of Baghdad and the impact on civilians",
          "Thom recorded all three vocal harmonies himself",
          "Only 1:59 long but emotionally devastating",
        ],
      },
      {
        number: 11,
        title: "A Punch Up at a Wedding",
        fileName: "11 - A Punchup at a Wedding [FLAC][916 kbps].flac",
        duration: "4:57",
        durationSeconds: 297,
        description:
          "A groove-based track attacking a hostile music critic. The subtitle: 'No no no no no no no no.'",
      },
      {
        number: 12,
        title: "Myxomatosis",
        fileName: "12 - Myxomatosis [FLAC][1016 kbps].flac",
        duration: "3:52",
        durationSeconds: 232,
        description:
          "Named after the rabbit disease, a glitchy, distorted track about media manipulation and thought control.",
        funFacts: [
          "Named after the disease used to control rabbit populations",
          "The subtitle is 'Judge, Jury & Executioner'",
          "Features one of the most aggressive bass tones on any Radiohead record",
        ],
      },
      {
        number: 13,
        title: "Scatterbrain",
        fileName: "13 - Scatterbrain [FLAC][868 kbps].flac",
        duration: "3:21",
        durationSeconds: 201,
        description:
          "A gentle, rain-soaked ballad about sensory overload and the beauty in chaos.",
      },
      {
        number: 14,
        title: "A Wolf at the Door",
        fileName: "14 - A Wolf at the Door [FLAC][939 kbps].flac",
        duration: "3:21",
        durationSeconds: 201,
        description:
          "A frantic, spoken-word-heavy closer — Thom rapid-fire delivers paranoid lyrics about violence, consumerism, and dread over a gentle guitar backdrop.",
        funFacts: [
          "The subtitle is 'It Girl. Rag Doll'",
          "Features Thom's most rapid-fire vocal delivery",
          "The juxtaposition of gentle music and terrifying lyrics is deliberate",
        ],
      },
    ],
  },
  {
    id: "in-rainbows",
    title: "In Rainbows",
    year: 2007,
    folderName: "2007 - In Rainbows -Album",
    trackCount: 18,
    coverPath: "/covers/in-rainbows.jpg",
    accentColor: "hsl(330, 60%, 55%)",
    accentColorRGB: "204, 56, 143",
    description:
      "Released in a revolutionary 'pay what you want' model, In Rainbows is widely considered Radiohead's warmest and most sensual album. After the angular experimentation of their previous records, In Rainbows embraces intimacy, texture, and groove. The songs — many refined over years of live performance — glow with a lush, organic warmth. It's an album about desire, connection, and the spaces between people, wrapped in some of the most meticulously crafted production of the band's career.",
    producer: "Nigel Godrich & Radiohead",
    label: "Self-released / XL Recordings",
    recordedAt: "Tottenham House, Wiltshire & Halswell House, Somerset, 2005–2007",
    tracks: [
      {
        number: 1,
        title: "15 Step",
        fileName: "0101 - 15 Step [FLAC][900 kbps].flac",
        duration: "3:58",
        durationSeconds: 238,
        description:
          "A buoyant, handclap-driven opener in 5/4 time that feels deceptively natural. The handclaps were recorded by schoolchildren.",
        funFacts: [
          "Written in 5/4 time but feels completely natural",
          "The handclaps were recorded with children from a local school",
          "Used in the Twilight movie soundtrack",
        ],
      },
      {
        number: 2,
        title: "Bodysnatchers",
        fileName: "0102 - Bodysnatchers [FLAC][985 kbps].flac",
        duration: "4:02",
        durationSeconds: 242,
        description:
          "A raw, urgent guitar track — the most aggressive song on the album. Recorded live in one take to capture its ferocious energy.",
        funFacts: [
          "Recorded in a single take to capture the live energy",
          "One of the most guitar-driven songs in their later catalog",
        ],
      },
      {
        number: 3,
        title: "Nude",
        fileName: "0103 - Nude [FLAC][854 kbps].flac",
        duration: "4:15",
        durationSeconds: 255,
        description:
          "A staggeringly beautiful ballad that the band had performed since the late '90s but never perfected until now. Thom's falsetto soars over a bed of bass, strings, and gentle electronics.",
        funFacts: [
          "Originally known as 'Big Ideas (Don't Get Any)' from OK Computer era",
          "Took nearly 10 years to record to the band's satisfaction",
          "Features one of Thom's most stunning vocal performances",
        ],
      },
      {
        number: 4,
        title: "Weird Fishes/Arpeggi",
        fileName: "0104 - Weird Fishes+Arpeggi [FLAC][898 kbps].flac",
        duration: "5:18",
        durationSeconds: 318,
        description:
          "A transcendent, cascading masterpiece built on interlocking guitar arpeggios that evoke deep ocean currents. One of the most beloved songs in the Radiohead catalog.",
        funFacts: [
          "Features four layered guitar parts creating a cascading effect",
          "Named after the arpeggio technique used throughout",
          "Frequently cited as fans' favorite Radiohead song",
          "The build from gentle arpeggios to thunderous climax is meticulously arranged",
        ],
      },
      {
        number: 5,
        title: "All I Need",
        fileName: "0105 - All I Need [FLAC][861 kbps].flac",
        duration: "3:49",
        durationSeconds: 229,
        description:
          "A slow-burning love song that builds from a whisper to a devastating orchestral climax. One of the band's most emotionally raw compositions.",
        funFacts: [
          "Described by Thom as being about 'obsessive, desperate love'",
          "The glockenspiel ending creates one of the most cathartic moments in the catalog",
        ],
      },
      {
        number: 6,
        title: "Faust Arp",
        fileName: "0106 - Faust Arp [FLAC][810 kbps].flac",
        duration: "2:10",
        durationSeconds: 130,
        description:
          "A brief, string-laden acoustic piece — like a Radiohead take on a baroque chamber music miniature.",
      },
      {
        number: 7,
        title: "Reckoner",
        fileName: "0107 - Reckoner [FLAC][980 kbps].flac",
        duration: "4:50",
        durationSeconds: 290,
        description:
          "A shimmering, falsetto-driven meditation on mortality and reckoning — one of the most beautiful songs Radiohead ever created. The percussion and vocal harmonies create a celestial, floating quality.",
        funFacts: [
          "Completely different from the aggressive song of the same name performed in the early 2000s",
          "The layered percussion creates an almost celestial atmosphere",
          "Frequently cited as one of the best songs of the 2000s",
        ],
      },
      {
        number: 8,
        title: "House of Cards",
        fileName: "0108 - House of Cards [FLAC][806 kbps].flac",
        duration: "5:28",
        durationSeconds: 328,
        description:
          "A sultry, groove-based track about infidelity and suburban ennui. The music video used 3D scanning technology instead of traditional cameras.",
        funFacts: [
          "The music video was shot entirely with structured-light 3D scanning — no cameras used",
          "One of the most sensual songs in the Radiohead catalog",
        ],
      },
      {
        number: 9,
        title: "Jigsaw Falling into Place",
        fileName: "0109 - Jigsaw Falling Into Place [FLAC][1000 kbps].flac",
        duration: "4:09",
        durationSeconds: 249,
        description:
          "A kinetic, driving track about a night out and the moment everything clicks — or falls apart. The energy builds relentlessly.",
      },
      {
        number: 10,
        title: "Videotape",
        fileName: "0110 - Videotape [FLAC][699 kbps].flac",
        duration: "4:40",
        durationSeconds: 280,
        description:
          "A devastating piano-led closer about recording a final message before death. The simplicity is deceptive — the real beat is syncopated against the piano in a way most listeners never notice.",
        funFacts: [
          "The hidden rhythmic complexity was analyzed extensively by music theorists",
          "The 'real' downbeat doesn't fall where most listeners expect",
          "Live versions featured a much fuller, more emotional arrangement",
          "One of the most analyzed songs in modern music theory",
        ],
      },
      // Second disc of the collection
      {
        number: 11,
        title: "MK 1",
        fileName: "0201 - MK 1 [FLAC][595 kbps].flac",
        duration: "1:03",
        durationSeconds: 63,
      },
      {
        number: 12,
        title: "Down Is the New Up",
        fileName: "0202 - Down Is the New Up [FLAC][930 kbps].flac",
        duration: "4:59",
        durationSeconds: 299,
      },
      {
        number: 13,
        title: "Go Slowly",
        fileName: "0203 - Go Slowly [FLAC][897 kbps].flac",
        duration: "3:48",
        durationSeconds: 228,
      },
      {
        number: 14,
        title: "MK 2",
        fileName: "0204 - MK 2 [FLAC][465 kbps].flac",
        duration: "0:53",
        durationSeconds: 53,
      },
      {
        number: 15,
        title: "Last Flowers",
        fileName: "0205 - Last Flowers [FLAC][799 kbps].flac",
        duration: "4:26",
        durationSeconds: 266,
      },
      {
        number: 16,
        title: "Up on the Ladder",
        fileName: "0206 - Up on the Ladder [FLAC][843 kbps].flac",
        duration: "4:17",
        durationSeconds: 257,
      },
      {
        number: 17,
        title: "Bangers + Mash",
        fileName: "0207 - Bangers + Mash [FLAC][1068 kbps].flac",
        duration: "3:19",
        durationSeconds: 199,
      },
      {
        number: 18,
        title: "4 Minute Warning",
        fileName: "0208 - 4 Minute Warning [FLAC][777 kbps].flac",
        duration: "4:06",
        durationSeconds: 246,
      },
    ],
  },
  {
    id: "king-of-limbs",
    title: "The King of Limbs",
    year: 2011,
    folderName: "2011 - The King of Limbs -Album",
    trackCount: 8,
    coverPath: "/covers/king-of-limbs.jpg",
    accentColor: "hsl(90, 30%, 40%)",
    accentColorRGB: "102, 133, 71",
    description:
      "Radiohead's shortest and most rhythmically complex album. The King of Limbs is a deep dive into loop-based composition, polyrhythmic percussion, and organic electronic textures. Named after an ancient oak tree in Savernake Forest, the album evokes nature, ritual, and the hypnotic quality of repeated patterns. Though initially polarizing, it has grown in reputation as one of the band's most rewarding listens — a headphone album that reveals new layers with each play.",
    producer: "Nigel Godrich & Radiohead",
    label: "Ticker Tape Ltd / XL Recordings",
    recordedAt: "The Hospital Club, London & Radiohead's studio, 2010",
    tracks: [
      {
        number: 1,
        title: "Bloom",
        fileName: "01 - Bloom [FLAC][838 kbps].flac",
        duration: "5:15",
        durationSeconds: 315,

        description:
          "A polyrhythmic opening built on layers of looped piano, drums, and bass that seem to tumble over each other. Evokes ocean currents and natural cycles.",
        funFacts: [
          "Hans Zimmer rearranged this song for the Blue Planet II documentary",
          "The piano loop creates a constantly shifting rhythmic feel",
          "Live performances feature significantly different, more dynamic arrangements",
        ],
      },
      {
        number: 2,
        title: "Morning Mr Magpie",
        fileName: "02 - Morning Mr Magpie [FLAC][792 kbps].flac",
        duration: "4:41",
        durationSeconds: 281,
        description:
          "A funky, groove-driven track about artistic theft — addressed to someone who has stolen ideas. The guitar riff has a jagged, accusatory quality.",
      },
      {
        number: 3,
        title: "Little by Little",
        fileName: "03 - Little by Little [FLAC][888 kbps].flac",
        duration: "4:27",
        durationSeconds: 267,
        description:
          "A slinky, guitar-driven track with a sinuous melody — one of the more immediately accessible songs on the album.",
      },
      {
        number: 4,
        title: "Feral",
        fileName: "04 - Feral [FLAC][822 kbps].flac",
        duration: "3:13",
        durationSeconds: 193,
        description:
          "The album's most abstract track — a rhythmic, largely wordless electronic piece. Primal and animalistic, like something from the forest floor.",
        funFacts: [
          "Almost entirely wordless — one of the most abstract Radiohead songs",
          "Live versions transform it into a much more dynamic, bass-heavy experience",
        ],
      },
      {
        number: 5,
        title: "Lotus Flower",
        fileName: "05 - Lotus Flower [FLAC][866 kbps].flac",
        duration: "5:01",
        durationSeconds: 301,
        description:
          "The album's lead single — a sinuous, electronic-soul track with one of Thom's most physical vocal performances. The music video of Thom's dancing became a viral sensation.",
        funFacts: [
          "The music video of Thom dancing went viral and became a major internet meme",
          "The dance was choreographed by Wayne McGregor",
          "Thom performed the dance in a single take",
        ],
      },
      {
        number: 6,
        title: "Codex",
        fileName: "06 - Codex [FLAC][531 kbps].flac",
        duration: "4:47",
        durationSeconds: 287,
        description:
          "A hushed, meditative piano ballad — one of the most peaceful songs in the Radiohead catalog. Like finding a clearing in a dense forest.",
        funFacts: [
          "Features trumpeter Peter Pettinger",
          "The calm, meditative quality stands in stark contrast to the album's rhythmic complexity",
        ],
      },
      {
        number: 7,
        title: "Give Up the Ghost",
        fileName: "07 - Give Up the Ghost [FLAC][707 kbps].flac",
        duration: "4:50",
        durationSeconds: 290,
        description:
          "An acoustic, loop-based song built from layers of Thom's voice recorded and looped live. Ethereal and deeply moving.",
        funFacts: [
          "Built by layering live vocal loops during recording",
          "One of the most intimate and stripped-back recordings the band has made",
        ],
      },
      {
        number: 8,
        title: "Separator",
        fileName: "08 - Separator [FLAC][817 kbps].flac",
        duration: "5:20",
        durationSeconds: 320,
        description:
          "A luminous, hopeful closer — the album's most uplifting moment. 'If you think this is over then you're wrong.' A promise of renewal.",
        funFacts: [
          "The most optimistic closing track in Radiohead's catalog",
          "The drum pattern blends live and electronic elements seamlessly",
          "Thom has said this was the song that unlocked the entire album",
        ],
      },
    ],
  },
  {
    id: "moon-shaped-pool",
    title: "A Moon Shaped Pool",
    year: 2016,
    folderName: "2016 - A Moon Shaped Pool -Album",
    trackCount: 11,
    coverPath: "/covers/moon-shaped-pool.jpg",
    accentColor: "hsl(220, 20%, 60%)",
    accentColorRGB: "127, 137, 163",
    description:
      "Radiohead's most emotionally naked album, released during the aftermath of Thom Yorke's separation from his partner of 23 years. A Moon Shaped Pool is an orchestral, hauntingly beautiful record built around Jonny Greenwood's chamber music arrangements and some of the band's oldest unreleased songs, finally given their definitive form. The album is suffused with loss, regret, and the bittersweet passage of time. Widely regarded as one of their finest works.",
    producer: "Nigel Godrich & Radiohead",
    label: "XL Recordings",
    recordedAt: "La Fabrique Studios, Saint-Rémy-de-Provence, France, 2014–2015",
    tracks: [
      {
        number: 1,
        title: "Burn the Witch",
        fileName: "0101 - Burn the Witch [FLAC][1739 kbps].flac",
        duration: "3:40",
        durationSeconds: 220,
        description:
          "A taut, string-driven opener about mob mentality and paranoia. The Penderecki-influenced pizzicato strings create unbearable tension.",
        funFacts: [
          "The title had appeared in Radiohead artwork since 2000",
          "The stop-motion music video references The Wicker Man",
          "The string arrangement is inspired by Krzysztof Penderecki's compositions",
          "Was the lead single, debuting with the entire band's internet presence being erased",
        ],
      },
      {
        number: 2,
        title: "Daydreaming",
        fileName: "0102 - Daydreaming [FLAC][1477 kbps].flac",
        duration: "6:24",
        durationSeconds: 384,
        description:
          "A spectral, piano-led journey through doorways and memories. At the end, a reversed vocal reveals the phrase 'half of my life.' Devastating in the context of Thom's separation.",
        funFacts: [
          "The reversed vocal at the end says 'half of my life' — referring to Thom's 23-year relationship",
          "The Paul Thomas Anderson-directed video shows Thom walking through endless doorways",
          "One of the longest songs in the Radiohead catalog",
        ],
      },
      {
        number: 3,
        title: "Decks Dark",
        fileName: "0103 - Decks Dark [FLAC][1507 kbps].flac",
        duration: "4:41",
        durationSeconds: 281,
        description:
          "A gorgeous, synth-washed track about an alien visitation — or perhaps the overwhelming arrival of change itself.",
        funFacts: [
          "Thom described it as being about 'the mothership coming down'",
          "Features lush orchestral arrangements by Jonny Greenwood",
        ],
      },
      {
        number: 4,
        title: "Desert Island Disk",
        fileName: "0104 - Desert Island Disk [FLAC][1486 kbps].flac",
        duration: "3:44",
        durationSeconds: 224,
        description:
          "An acoustic, folk-influenced meditation on starting over — stripping life down to essentials. Named after the BBC Radio 4 show.",
      },
      {
        number: 5,
        title: "Ful Stop",
        fileName: "0105 - Ful Stop [FLAC][1518 kbps].flac",
        duration: "6:07",
        durationSeconds: 367,
        description:
          "A krautrock-influenced groove that builds hypnotically over six minutes. Dark, propulsive, and trance-like.",
        funFacts: [
          "The deliberately misspelled title mirrors the album's fractured emotional state",
          "Influenced by krautrock bands like Can and Neu!",
        ],
      },
      {
        number: 6,
        title: "Glass Eyes",
        fileName: "0201 - Glass Eyes [FLAC][1416 kbps].flac",
        duration: "2:52",
        durationSeconds: 172,
        description:
          "A brief, piano-and-strings piece about anxiety and disconnection. Like a Satie piece rewritten for the modern age.",
      },
      {
        number: 7,
        title: "Identikit",
        fileName: "0202 - Identikit [FLAC][1481 kbps].flac",
        duration: "4:26",
        durationSeconds: 266,
        description:
          "A driving, synth-and-guitar track about identity and connection — featuring a memorable choir-like vocal section and one of Jonny's most inventive guitar solos.",
        funFacts: [
          "Performed live as early as 2012 in a significantly different form",
          "Features a prominent vocal choir section",
        ],
      },
      {
        number: 8,
        title: "The Numbers",
        fileName: "0203 - The Numbers [FLAC][1548 kbps].flac",
        duration: "5:45",
        durationSeconds: 345,
        description:
          "A folk-protest song about climate change, featuring warm acoustic guitar and sweeping orchestral arrangements. Originally titled 'Silent Spring' after Rachel Carson's book.",
        funFacts: [
          "Originally called 'Silent Spring' after the Rachel Carson environmental classic",
          "First performed by Thom at the Paris climate talks in 2015",
          "Features some of Jonny's most lush orchestral writing",
        ],
      },
      {
        number: 9,
        title: "Present Tense",
        fileName: "0204 - Present Tense [FLAC][1551 kbps].flac",
        duration: "5:06",
        durationSeconds: 306,
        description:
          "A bossa nova-influenced meditation on living in the moment and avoiding regret. One of the album's most rhythmically distinctive tracks.",
        funFacts: [
          "Features a prominent bossa nova rhythm — unusual for Radiohead",
          "First performed solo by Thom at Le Bataclan in Paris",
        ],
      },
      {
        number: 10,
        title: "Tinker Tailor Soldier Sailor Rich Man Poor Man Beggar Man Thief",
        fileName: "0205 - Tinker Tailor Soldier Sailor Rich Man Poor Man Beggar Man Thief [FLAC][1589 kbps].flac",
        duration: "5:03",
        durationSeconds: 303,
        description:
          "The album's longest title — a slowly unfolding orchestral piece based on the children's counting rhyme. Builds from near silence to a wall of strings.",
      },
      {
        number: 11,
        title: "True Love Waits",
        fileName: "0206 - True Love Waits [FLAC][1381 kbps].flac",
        duration: "4:43",
        durationSeconds: 283,
        description:
          "The album's devastating closer - a song the band had performed since 1995 but never studio recorded until now. Stripped to solo piano, it becomes a raw monument to lost love. 'Don't leave.'",
        funFacts: [
          "First performed live in 1995 - fans waited 21 years for a studio version",
          "The acoustic live version from 'I Might Be Wrong' was already beloved",
          "The solo piano arrangement transforms it into something even more devastating",
          "Released shortly after Thom's separation, giving the lyrics shattering new context",
          "Widely regarded as one of the most emotionally powerful album closers ever recorded",
        ],
      },
    ],
  },
];

export function getAlbumBySlug(slug: string): Album | undefined {
  return albums.find((a) => a.id === slug);
}
