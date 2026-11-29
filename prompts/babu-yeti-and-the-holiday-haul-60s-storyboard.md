# Babu Yeti and the Holiday Haul 60s Storyboard

A holiday-market order turns into a game of hide-and-seek when Babu tries to tuck away a pile of woven baskets before Papa notices. The surprise gets better once the family can enjoy it together.

The film is vertical 9:16 at 720p, with six 10-second Google Flow Agent prompts. Gesture, expression, music, and sound effects tell the story. The saved Characters @Papa Yeti, @Mama Yeti, and @Babu Yeti carry the family’s appearance. Two standalone promotional cover prompts follow the videos.

## Google Flow Agent instructions

### Instruction 1 - Yeti family series

Reference: None

```text
This project makes one original 3D animated short film about a family of three Yetis. Every video is made with Gemini Omni 1.2 Flash, selected as "Omni 1.2 Flash" in the model menu, never Omni 1.1 Flash. Every video is vertical 9:16 and exactly 10 seconds long, never 15 seconds, with music and sound effects and no dialogue. Generate every video at 720p, never 360p, unless I ask for a 360p draft.

The Yetis are the saved Characters @Papa Yeti, @Mama Yeti, and @Babu Yeti. Use only the ones my prompt names, and draw each exactly as its saved Character. Never redesign, recolour, or restyle them, and never add another Yeti, a duplicate, or anyone my prompt does not name. Their sizes never change: whenever Babu Yeti stands with a grown-up, the top of his curl reaches only the grown-up's belly, and he is never placed nearer the camera than a grown-up beside him.

Every Yeti hand has five separate fingers, never three or four, and no claws. Every Yeti back is thick fur from shoulders to knees with no tail. Nothing is ever on a Yeti's head but its own tuft, and they wear nothing.

Style: stylized 3D CGI with ultra-realistic soft fur strands and cinematic light with a soft rim on the fur. No on-screen text, captions, logos, borders, or split screens.
```

### Instruction 2 - Holiday Haul story

Reference: `Plate - Winter Hearthroom`

```text
A winter holiday comedy about Babu Yeti trying to hide a surprisingly large market order of ornaments, then finding it more fun to share them.

Babu Yeti receives, hides, and finally opens the order in Videos 1–6. Mama Yeti delivers the first basket in Video 1 and hangs a bell in Video 5 before joining the final family shot in Video 6. Papa Yeti notices the basket in Video 3, accepts the surprise in Videos 4–5, and hangs the star in Video 6. The midpoint peaks on Babu Yeti's worried face as the attempt at hiding the order becomes obvious.

The Winter Hearthroom is the only location in Videos 1–6. Video 1 opens on Plate - Winter Hearthroom. Videos 2, 3, 4, 5, and 6 open on End frame V1, End frame V2, End frame V3, End frame V4, and End frame V5 respectively. Name saved frames exactly as specified before use.

Amber wall lanterns and the blue window begin soft, sharpen into cool side light at the discovery, and return to soft honey tones. Plucked fiddle and bassoon swell from measured curiosity into brisk comedy with brushed frame drum, pause on a bassoon tone at the midpoint, then settle into a warm trio and a quiet duet. Keep the stove crackle and the window wind low. The key props are lidded market baskets, a wooden tally peg, a shallow wooden sled, a russet wool runner, and carved wooden ornaments.
```

### Instruction 3 - Clip rules

Reference: None

```text
This film is 6 videos, generated one at a time and in order. For each video I paste a prompt that names the video, the image it opens on, and three to six timestamped shots on its own 00:00 to 00:10 clock, joined by hard cuts. Generate it as one 10-second Omni 1.2 Flash video, vertical 9:16, at 720p, as written: keep its shots, order, timestamps, camera moves, faces, light, and sound, and do not rewrite, extend, or add to it unless I ask. Never treat a timestamp as a reason to make a longer video or to split the prompt into several videos.

Each prompt calls each linked character with @ once, in its Cast line. Every later mention of that name without @ is the same character, drawn exactly as its saved Character. If an @ name in the Cast line is not a saved Character, draw that character from the description that follows it there. A character the Cast line names without @ is not linked: draw it only from the words that follow its name there, keep it the same in every shot, and never attach its saved Character.

Each shot line begins "In frame:" and shows only the characters it names there, each exactly once, in one body, at one place. Never add a character the shot does not name, a second copy of a character, or anyone from the Cast line who is not in that shot. Cut between shots; never gather the whole cast into one frame unless a shot names them all.

Generate every video in Reference-to-Video (R2V, Ingredients) mode, never First Frame (I2V): its opening image and its @ Characters are references together, and its first frame matches the opening image. Never switch to I2V or drop the Characters to use a start image; if you must choose, choose R2V. Video 1 opens on the location plate its prompt names. When I approve a video, save its last clean, held frame as "End frame V<number>"; if you cannot save a frame, tell me. Each later video opens on the end frame its prompt names: match its positions, faces, light, and colours exactly at the first frame. Use only the images a prompt names; never use a grid, collage, or multi-panel image as a reference.

Two separate limits apply to each video, and images never count toward the Character limit. Characters: at most 3 linked @ Characters; count only the Character chips, never the opening image, a plate, or an end frame. References: at most 7 in all, the images plus the linked Characters. So 1 image + 3 Characters = 4 references is within both limits: generate it. The Yetis are always among the linked Characters. Only if my prompt box links 4 or more Characters, or holds 8 or more references in all, do not generate and do not drop, swap, unlink, or merge any reference yourself, above all a Yeti; tell me both counts and stop.

Ask before every generation. Name new clips "V<number> - <title> - take <n>".

If a generation is refused, tell me which words or images most likely triggered it, quote them, and propose the smallest rewrite that keeps the timestamps, the names, the setting, the beats, the light, and the music. "Interests of third-party content providers" means a name, a style, a song, or a beat too close to a famous film; "may violate our policies" means a brand, a device, on-screen text, dialogue, or an effect that reads as harm.
```

## Agent setup prompt

```text
Generate one image with Nano Banana Pro, vertical 9:16, and name it "Plate - Winter Hearthroom". This is the empty location Video 1 opens on. Give the image exactly that name. Do not generate any video yet.
Plate - Winter Hearthroom: Vertical 9:16 aspect ratio, full-frame portrait wide composition at eye level. 3D animated premium shot, high-quality 3D CGI rendering, ultra-realistic soft fur texture, cinematic lighting, soft warm illumination highlighting individual strands of fur. A Himalayan stone hearthroom on a winter holiday evening has an entry door and low receiving stool at the left, a recessed window bench in the center, an iron stove and low branch display at the right, wool runners over slate, amber wall lanterns, and lightly falling snow beyond the blue window. Soft amber key from the high wall lanterns, soft slate fill and cool window accents, warm and inviting, deep focus. The door and its low stool occupy the left third, the bench recess is centered, and the stove and branch display sit to the right. Leave a visible slate lane from the stool to the bench. No characters, people, or animals are in this image.
```

## Image map

| Paste | Attach in the prompt box, in this order | What each image is for | References |
| --- | --- | --- | --- |
| Instruction 2 card | `Plate - Winter Hearthroom` | The card's Reference image | 1 image |
| Video 1 - A Peg for the Market Order | `Plate - Winter Hearthroom` | Opening image | 1 image + 2 Characters = 3 of 7. Characters 2 of 3. |
| Video 2 - Too Much Wicker | `End frame V1` (saved from the approved Video 1), no plate | Opening image | 1 image + 1 Character = 2 of 7. Characters 1 of 3. |
| Video 3 - The Basket Gives Him Away | `End frame V2` (saved from the approved Video 2), no plate | Opening image | 1 image + 2 Characters = 3 of 7. Characters 2 of 3. |
| Video 4 - The Basket Opens | `End frame V3` (saved from the approved Video 3), no plate | Opening image | 1 image + 2 Characters = 3 of 7. Characters 2 of 3. |
| Video 5 - A Star to Share | `End frame V4` (saved from the approved Video 4), no plate | Opening image | 1 image + 3 Characters = 4 of 7. Characters 3 of 3. |
| Video 6 - One More Basket | `End frame V5` (saved from the approved Video 5), no plate | Opening image | 1 image + 3 Characters = 4 of 7. Characters 3 of 3. |

Characters attach from each Agent prompt's `Cast:` line, never by hand. Never attach a grid, a triptych, or any image this map does not name.

---

## Video 1 - A Peg for the Market Order

Images: attach `Plate - Winter Hearthroom` (opening image) in the prompt box, nothing else. References: 1 image + 2 Characters = 3 of 7. Characters: 2 of 3.

Agent prompt:

```text
Generate Video 1 - A Peg for the Market Order as one 10-second Omni 1.2 Flash video, vertical 9:16, 720p, exactly as written below. Generate it in Reference-to-Video (R2V, Ingredients) mode, never First Frame (I2V) mode: use the image Plate - Winter Hearthroom and every @ Character in the Cast line together as references, and make the first frame match the image Plate - Winter Hearthroom. Reference count: 1 image + 2 linked Characters = 3 of 7 references, 2 of 3 Characters, within both limits.
Vertical 9:16 video, 720p, 10 seconds, four shots joined by hard cuts. 3D animated premium shot, high-quality 3D CGI rendering, ultra-realistic soft fur texture, cinematic lighting, soft warm illumination highlighting individual strands of fur.
Cast: @Mama Yeti, @Babu Yeti. Draw Mama Yeti and Babu Yeti exactly as their saved Characters. Each shot shows only the characters its In frame list names, each exactly once.
Setting: A Himalayan stone hearthroom on a winter holiday evening has an entry door and low receiving stool at the left, a recessed window bench in the center, an iron stove and low branch display at the right, wool runners over slate, amber wall lanterns, and lightly falling snow beyond the blue window.
00:00-00:03, Wide Shot (whole hearthroom), Eye Level. In frame: no characters, only the empty hearthroom. The left door and low stool sit beneath an amber lantern in a still room. The open slate lane to the center bench reads clearly below the blue window. Crane Down gently from rest toward the slate lane. Light: soft amber key from the high wall lanterns, soft slate fill and cool window accents, warm and inviting, deep focus.
00:03-00:05, Full Shot (head to feet), Low Angle. In frame: Mama Yeti, and no one else. Mama Yeti on the left third lowers one closed lidded market basket onto the receiving stool with both five-fingered hands, a gentle closed-mouth smile with soft, warm eyes as the basket comes to rest. Static at stool height. Light: soft amber door-side lantern key with a warm fur rim and clear air around Mama Yeti, amber and slate, welcoming, deep focus.
00:05-00:07, Insert (stool corner and wooden tally peg), High Angle. In frame: no characters, only the receiving stool beside the market basket. A smooth wooden tally peg lies diagonally in a shallow groove at the center, beside the rim of the closed basket. Static above the stool corner. Light: soft amber wall lantern key from upper left and slate bounce, quiet warm browns, shallow focus.
00:07-00:10, Medium Close-Up (chest up), Eye Level. In frame: Babu Yeti, and no one else. Babu Yeti on the left third lifts the smooth wooden tally peg to chest height with a five-fingered hand, wearing a curious face with head tilted and mouth closed in a small pout, no smile. Babu Yeti stands on the left third beside the receiving stool with a smooth wooden tally peg pinched at chest height in one five-fingered hand, wearing a curious face with head tilted and mouth closed in a small pout, no smile as he looks to frame right toward the incoming market order, off-screen against the still pine door. Static, ending on a held frame. Light: soft amber wall lantern key from upper left, a cool window rim on the fur and clear air around Babu Yeti, warm amber and slate, expectant, shallow focus.
Sound: A slow plucked fiddle and soft bassoon make the first two shots cozy, then settle into a measured, inquisitive pair of notes through the peg and Babu Yeti shots. Under the music are the soft hiss of wind at the window, a low stove crackle, wicker on wood, and a small wooden click. No dialogue, no lyrics.
Avoid: photorealistic humans, scary monsters, horror elements, flat lighting, extra Yetis, and, on any Yeti, human skin, visible pores, sharp teeth, sharp claws, hands with three or four fingers, animal paws, white or grey fur, an ape-like or gorilla-like body, clothing, hats, or accessories, on-screen text, captions, borders, split screens.
```

---

## Video 2 - Too Much Wicker

Images: attach `End frame V1` (opening image, saved from the approved Video 1), no plate in the prompt box, nothing else. References: 1 image + 1 Character = 2 of 7. Characters: 1 of 3.

Agent prompt:

```text
Generate Video 2 - Too Much Wicker as one 10-second Omni 1.2 Flash video, vertical 9:16, 720p, exactly as written below. Generate it in Reference-to-Video (R2V, Ingredients) mode, never First Frame (I2V) mode: use the image End frame V1 and every @ Character in the Cast line together as references, and make the first frame match the image End frame V1. Reference count: 1 image + 1 linked Character = 2 of 7 references, 1 of 3 Characters, within both limits.
Vertical 9:16 video, 720p, 10 seconds, five shots joined by hard cuts. 3D animated premium shot, high-quality 3D CGI rendering, ultra-realistic soft fur texture, cinematic lighting, soft warm illumination highlighting individual strands of fur.
Cast: @Babu Yeti. Draw Babu Yeti exactly as his saved Character. Each shot shows only the characters its In frame list names, each exactly once.
Setting: A Himalayan stone hearthroom on a winter holiday evening has an entry door and low receiving stool at the left, a recessed window bench in the center, an iron stove and low branch display at the right, wool runners over slate, amber wall lanterns, and lightly falling snow beyond the blue window.
00:00-00:01.5, Medium Close-Up (chest up), Eye Level. In frame: Babu Yeti, and no one else. Babu Yeti stands on the left third beside the receiving stool with a smooth wooden tally peg pinched at chest height in one five-fingered hand, wearing a curious face with head tilted and mouth closed in a small pout, no smile as he looks to frame right toward the incoming market order, off-screen against the still pine door. Static from rest. Light: soft amber wall lantern key from upper left, a cool window rim on the fur and clear air around Babu Yeti, warm amber and slate, expectant, shallow focus.
00:01.5-00:03, Insert (peg and socket filling the frame), Low Angle. In frame: Babu Yeti, and no one else. From the left third Babu Yeti's five-fingered hand slips the peg into a round socket in the receiving stool, with several closed market baskets lined up just beyond in the shallow background. Static on the seated peg. Light: soft amber wall lantern key from upper left with slate bounce, a fine cool rim on the wrist fur and clear air around Babu Yeti, quiet warm browns, shallow focus.
00:03-00:05, Full Shot (head to feet), Eye Level. In frame: Babu Yeti, and no one else. Babu Yeti, with thick fur covering the whole back and no tail, leans from the left third into a shallow wooden sled loaded with two closed market baskets and pushes it toward screen right with both five-fingered hands, wearing a straining face with a furrowed brow and mouth pulled into a grimace, no smile as it reaches the window bench. Tracking right at a brisk walking pace. Light: warm left lantern key, cool window rim on the fur and clear air around Babu Yeti, amber against dusk blue, brisk, deep focus.
00:05-00:07, Medium Wide Shot (head to knees), Low Angle. In frame: Babu Yeti, and no one else. Babu Yeti raises a small closed basket onto two broad closed baskets already nestled under the bench, both five-fingered hands on the rim and a determined face with a small furrowed brow and mouth pressed shut, no smile on the left third. Static by the bench. Light: warm left lantern key, cool window rim on the fur and clear air around Babu Yeti, amber against dusk blue, brisk, deep focus.
00:07-00:10, Medium Shot (waist up), Eye Level. In frame: Babu Yeti, and no one else. Babu Yeti on the left third looks three-quarters right toward the crowded alcove off-screen, wearing a curious face with head tilted and mouth closed in a small pout, no smile against still wall boards. Babu Yeti, with thick fur covering the whole back and no tail, stands on the left third beside the filled bench alcove, pinching a loose corner of the folded russet wool runner at waist height with one five-fingered hand and wearing a determined face with a small furrowed brow and mouth pressed shut, no smile in three-quarter profile. Static, ending on a held frame. Light: soft side key from the left wall lantern and a cool window rim on the fur with clear air around Babu Yeti, amber and dusk blue, intent, shallow focus.
Sound: Keep the measured plucked fiddle and bassoon through the opening face and the peg insert. For the haul and the stacking, add a light brushed frame drum under a brisk, mischievous fiddle and bassoon pulse and carry it through the last shot. Sound the wooden peg tapping its socket, wicker shifting, soft feet on slate, and a low stove crackle. No dialogue, no lyrics.
Avoid: photorealistic humans, scary monsters, horror elements, flat lighting, extra Yetis, and, on any Yeti, human skin, visible pores, sharp teeth, sharp claws, hands with three or four fingers, animal paws, white or grey fur, an ape-like or gorilla-like body, clothing, hats, or accessories, on-screen text, captions, borders, split screens.
```

---

## Video 3 - The Basket Gives Him Away

Images: attach `End frame V2` (opening image, saved from the approved Video 2), no plate in the prompt box, nothing else. References: 1 image + 2 Characters = 3 of 7. Characters: 2 of 3.

Agent prompt:

```text
Generate Video 3 - The Basket Gives Him Away as one 10-second Omni 1.2 Flash video, vertical 9:16, 720p, exactly as written below. Generate it in Reference-to-Video (R2V, Ingredients) mode, never First Frame (I2V) mode: use the image End frame V2 and every @ Character in the Cast line together as references, and make the first frame match the image End frame V2. Reference count: 1 image + 2 linked Characters = 3 of 7 references, 2 of 3 Characters, within both limits.
Vertical 9:16 video, 720p, 10 seconds, six shots joined by hard cuts. 3D animated premium shot, high-quality 3D CGI rendering, ultra-realistic soft fur texture, cinematic lighting, soft warm illumination highlighting individual strands of fur.
Cast: @Babu Yeti, @Papa Yeti. Draw Babu Yeti and Papa Yeti exactly as their saved Characters. Each shot shows only the characters its In frame list names, each exactly once.
Setting: A Himalayan stone hearthroom on a winter holiday evening has an entry door and low receiving stool at the left, a recessed window bench in the center, an iron stove and low branch display at the right, wool runners over slate, amber wall lanterns, and lightly falling snow beyond the blue window.
00:00-00:01.5, Medium Shot (waist up), Eye Level. In frame: Babu Yeti, and no one else. Babu Yeti, with thick fur covering the whole back and no tail, stands on the left third beside the filled bench alcove, pinching a loose corner of the folded russet wool runner at waist height with one five-fingered hand and wearing a determined face with a small furrowed brow and mouth pressed shut, no smile in three-quarter profile. Static from rest. Light: soft side key from the left wall lantern and a cool window rim on the fur with clear air around Babu Yeti, amber and dusk blue, intent, shallow focus.
00:01.5-00:03, Insert (runner and basket rims filling the frame), Low Angle. In frame: Babu Yeti, and no one else. From the left third Babu Yeti's five-fingered hand draws the russet wool runner down from the bench over the front of the basket pile, with one wicker rim still protruding at center. Tilt Down briefly with the wool hem. Light: cool window key from the side with a fine amber lantern rim on the wrist fur and clear air around Babu Yeti, deep blue and russet wool, furtive, shallow focus.
00:03-00:05, Full Shot (head to feet), Low Angle. In frame: Babu Yeti, and no one else. Babu Yeti advances toward the camera from the left third with both five-fingered hands bracing the last broad, closed basket against his chest, wearing a straining face with a furrowed brow and mouth pulled into a grimace, no smile slightly above the bulky lid. Static at basket height. Light: cool side key from the window and amber lantern rim on the fur with clear air around Babu Yeti, dusk blue and muted gold, tense, deep focus.
00:05-00:07, Medium Close-Up (chest up), Eye Level. In frame: Papa Yeti, and no one else. Papa Yeti on the right third pauses over a wooden spinning top cupped in a five-fingered hand, turning three-quarters left toward the wicker rattle off-screen with a alarmed face with eyebrows raised high, eyes opened wide, and mouth open in a small gasp, no smile against the still slate wall. Static at eye level. Light: soft cool window key from upper left and a warm stove-side lantern rim on the fur, clear air around Papa Yeti, blue and amber, puzzled, shallow focus.
00:07-00:08.5, Full Shot (head to feet), Eye Level. In frame: Babu Yeti, and no one else. Babu Yeti on the left third pivots beside the last closed basket now on the floor and ends facing three-quarters right with both five-fingered hands spread at chest height, wearing a determined face with a small furrowed brow and mouth pressed shut, no smile with the draped baskets partly exposed. Static at the bench. Light: cool side key from the window and amber lantern rim on the fur with clear air around Babu Yeti, dusk blue and muted gold, tense, deep focus.
00:08.5-00:10, Close-Up (shoulders to top of head), Eye Level. In frame: Babu Yeti, and no one else. Babu Yeti holds on the left third with his shoulders squared and a worried face with a small frown and mouth closed in a tight line, no smile, looking three-quarters right toward the discovery off-screen, with only still stonework behind him. Static, ending on a held frame. Light: firm cool window key from screen left, amber lantern rim on the fur and clear air around Babu Yeti, low-key blue and warm brown, exposed, shallow focus.
Sound: Brisk, mischievous plucked fiddle, bassoon, and brushed frame drum continue through the first three shots. Thin to a questioning bassoon note on the reaction, a single fiddle pluck on the turn, and a suspended soft bassoon tone alone on the last face. Sound wool brushing wicker, a lid rattling against its rim, padded footfalls on slate, and the low stove crackle. No dialogue, no lyrics.
Avoid: photorealistic humans, scary monsters, horror elements, flat lighting, extra Yetis, and, on any Yeti, human skin, visible pores, sharp teeth, sharp claws, hands with three or four fingers, animal paws, white or grey fur, an ape-like or gorilla-like body, clothing, hats, or accessories, on-screen text, captions, borders, split screens.
```

---

## Video 4 - The Basket Opens

Images: attach `End frame V3` (opening image, saved from the approved Video 3), no plate in the prompt box, nothing else. References: 1 image + 2 Characters = 3 of 7. Characters: 2 of 3.

Agent prompt:

```text
Generate Video 4 - The Basket Opens as one 10-second Omni 1.2 Flash video, vertical 9:16, 720p, exactly as written below. Generate it in Reference-to-Video (R2V, Ingredients) mode, never First Frame (I2V) mode: use the image End frame V3 and every @ Character in the Cast line together as references, and make the first frame match the image End frame V3. Reference count: 1 image + 2 linked Characters = 3 of 7 references, 2 of 3 Characters, within both limits.
Vertical 9:16 video, 720p, 10 seconds, five shots joined by hard cuts. 3D animated premium shot, high-quality 3D CGI rendering, ultra-realistic soft fur texture, cinematic lighting, soft warm illumination highlighting individual strands of fur.
Cast: @Babu Yeti, @Papa Yeti. Draw Babu Yeti and Papa Yeti exactly as their saved Characters. Each shot shows only the characters its In frame list names, each exactly once.
Setting: A Himalayan stone hearthroom on a winter holiday evening has an entry door and low receiving stool at the left, a recessed window bench in the center, an iron stove and low branch display at the right, wool runners over slate, amber wall lanterns, and lightly falling snow beyond the blue window.
00:00-00:01.5, Close-Up (shoulders to top of head), Eye Level. In frame: Babu Yeti, and no one else. Babu Yeti holds on the left third with his shoulders squared and a worried face with a small frown and mouth closed in a tight line, no smile, looking three-quarters right toward the discovery off-screen, with only still stonework behind him. Static from rest. Light: firm cool window key from screen left, amber lantern rim on the fur and clear air around Babu Yeti, low-key blue and warm brown, exposed, shallow focus.
00:01.5-00:03, Medium Shot (waist up), Low Angle. In frame: Babu Yeti, and no one else. Babu Yeti on the left third folds the russet runner back onto the window bench with one five-fingered hand, wearing a determined face with a small furrowed brow and mouth pressed shut, no smile as the covered basket rims come back into view. Static beside the bench. Light: soft amber bench-side lantern key and a cool window rim on the fur with clear air around Babu Yeti, honey and slate, reassuring, shallow focus.
00:03-00:05, Insert (basket lid and wooden ornaments), High Angle. In frame: Babu Yeti, and no one else. From the left third Babu Yeti's five-fingered hand tips the loose wicker lid aside to expose a basket of carved wooden stars, bells, and looped wool cords. Tilt Down gently to the open basket. Light: soft amber lantern key from above, cool rim on the wrist fur and clear air around Babu Yeti, honey and woven straw, shallow focus.
00:05-00:07, Close-Up (shoulders to top of head), Eye Level. In frame: Papa Yeti, and no one else. Papa Yeti on the right third looks three-quarters left toward the open basket off-screen with a gentle closed-mouth smile with soft, warm eyes, against an unmoving slate wall. Static at eye level. Light: soft amber stove-side lantern key from upper right, cool window rim on the fur and clear air around Papa Yeti, honey and blue, tender, shallow focus.
00:07-00:10, Medium Close-Up (chest up), Eye Level. In frame: Babu Yeti, and no one else. Babu Yeti on the left third chooses one carved wooden star from the open basket with a five-fingered hand and a relieved soft smile with eyes relaxed. Babu Yeti stands on the left third beside the open basket, holding one carved wooden star in a five-fingered hand at chest height toward frame right, wearing a relieved soft smile with eyes relaxed. Static, ending on a held frame. Light: soft amber bench-side lantern key and a cool window rim on the fur with clear air around Babu Yeti, honey and slate, reassuring, shallow focus.
Sound: Hold the same soft suspended bassoon tone for the opening face. A slow, gentle plucked fiddle joins as the cover comes off and the contents appear, and the fiddle and bassoon settle into a warm unhurried pulse for the two faces. Cloth brushes the wicker, the lid gives a small hollow tap, and the stove ticks softly. No dialogue, no lyrics.
Avoid: photorealistic humans, scary monsters, horror elements, flat lighting, extra Yetis, and, on any Yeti, human skin, visible pores, sharp teeth, sharp claws, hands with three or four fingers, animal paws, white or grey fur, an ape-like or gorilla-like body, clothing, hats, or accessories, on-screen text, captions, borders, split screens.
```

---

## Video 5 - A Star to Share

Images: attach `End frame V4` (opening image, saved from the approved Video 4), no plate in the prompt box, nothing else. References: 1 image + 3 Characters = 4 of 7. Characters: 3 of 3.

Agent prompt:

```text
Generate Video 5 - A Star to Share as one 10-second Omni 1.2 Flash video, vertical 9:16, 720p, exactly as written below. Generate it in Reference-to-Video (R2V, Ingredients) mode, never First Frame (I2V) mode: use the image End frame V4 and every @ Character in the Cast line together as references, and make the first frame match the image End frame V4. Reference count: 1 image + 3 linked Characters = 4 of 7 references, 3 of 3 Characters, within both limits.
Vertical 9:16 video, 720p, 10 seconds, five shots joined by hard cuts. 3D animated premium shot, high-quality 3D CGI rendering, ultra-realistic soft fur texture, cinematic lighting, soft warm illumination highlighting individual strands of fur.
Cast: @Babu Yeti, @Papa Yeti, @Mama Yeti. Draw Babu Yeti, Papa Yeti, and Mama Yeti exactly as their saved Characters. Babu Yeti is a small baby; the top of his curl reaches only to the grown-ups' bellies. Each shot shows only the characters its In frame list names, each exactly once.
Setting: A Himalayan stone hearthroom on a winter holiday evening has an entry door and low receiving stool at the left, a recessed window bench in the center, an iron stove and low branch display at the right, wool runners over slate, amber wall lanterns, and lightly falling snow beyond the blue window.
00:00-00:01.5, Medium Close-Up (chest up), Eye Level. In frame: Babu Yeti, and no one else. Babu Yeti stands on the left third beside the open basket, holding one carved wooden star in a five-fingered hand at chest height toward frame right, wearing a relieved soft smile with eyes relaxed. Static from rest. Light: soft amber bench-side lantern key and a cool window rim on the fur with clear air around Babu Yeti, honey and slate, reassuring, shallow focus.
00:01.5-00:03, Full Shot (head to feet of both subjects), Eye Level. In frame: Babu Yeti and Papa Yeti, and no one else. On the left third Babu Yeti, his curl reaching only to Papa Yeti's belly and his relieved soft smile with eyes relaxed, passes the carved wooden star at chest height from his five-fingered hand to the open five-fingered hand of Papa Yeti on the right third, both on the same floor plane, Papa Yeti wearing a gentle closed-mouth smile with soft, warm eyes. Static on the handoff. Light: soft high amber lantern key and cool window rim on the fur with clear air around Babu Yeti and Papa Yeti, gold and dusk blue, tender, deep focus.
00:03-00:05, Insert (ornament and low branch tips), Eye Level. In frame: Mama Yeti, and no one else. From the right third Mama Yeti's five-fingered hand hooks the wool loop of a carved wooden bell onto a low branch at center, leaving it suspended below the branch tip. Static on the loop. Light: soft amber wall lantern key from above, cool rim on the wrist fur and clear air around Mama Yeti, honey and muted wool reds, shallow focus.
00:05-00:07, Medium Shot (waist up), Low Angle. In frame: Babu Yeti, and no one else. Babu Yeti on the left third sets the loose wicker lid upright beside the open basket with a five-fingered hand, wearing a cute playful smile beside the sorted decorations. Static at bench height. Light: soft amber bench-side lantern key and a cool window rim on the fur with clear air around Babu Yeti, honey and slate, reassuring, shallow focus.
00:07-00:10, Medium Close-Up (chest up), Eye Level. In frame: Papa Yeti, and no one else. Papa Yeti on the right third brings the carved star level with his chest in a five-fingered hand, wearing a gentle closed-mouth smile with soft, warm eyes. Papa Yeti stands on the right third by the low branch display, holding the wooden star by its loop at chest height in a five-fingered hand, wearing a gentle closed-mouth smile with soft, warm eyes as he looks left at the gift giver off-screen against a still slate wall. Static, ending on a held frame. Light: soft amber stove-side lantern key from upper right, cool window rim on the fur and clear air around Papa Yeti, honey and blue, tender, shallow focus.
Sound: Keep the same slow, warm plucked fiddle and bassoon through the opening face, then give the handoff and the arranging a gently rocking pace, adding a quiet brushed frame drum beneath the last two shots. Wool loops rasp softly on wood, a basket lid taps slate, and the low stove crackle continues. No dialogue, no lyrics.
Avoid: photorealistic humans, scary monsters, horror elements, flat lighting, extra Yetis, and, on any Yeti, human skin, visible pores, sharp teeth, sharp claws, hands with three or four fingers, animal paws, white or grey fur, an ape-like or gorilla-like body, clothing, hats, or accessories, on-screen text, captions, borders, split screens.
```

---

## Video 6 - One More Basket

Images: attach `End frame V5` (opening image, saved from the approved Video 5), no plate in the prompt box, nothing else. References: 1 image + 3 Characters = 4 of 7. Characters: 3 of 3.

Agent prompt:

```text
Generate Video 6 - One More Basket as one 10-second Omni 1.2 Flash video, vertical 9:16, 720p, exactly as written below. Generate it in Reference-to-Video (R2V, Ingredients) mode, never First Frame (I2V) mode: use the image End frame V5 and every @ Character in the Cast line together as references, and make the first frame match the image End frame V5. Reference count: 1 image + 3 linked Characters = 4 of 7 references, 3 of 3 Characters, within both limits.
Vertical 9:16 video, 720p, 10 seconds, four shots joined by hard cuts. 3D animated premium shot, high-quality 3D CGI rendering, ultra-realistic soft fur texture, cinematic lighting, soft warm illumination highlighting individual strands of fur.
Cast: @Papa Yeti, @Babu Yeti, @Mama Yeti. Draw Papa Yeti, Babu Yeti, and Mama Yeti exactly as their saved Characters. Babu Yeti is a small baby; the top of his curl reaches only to the grown-ups' bellies. Each shot shows only the characters its In frame list names, each exactly once.
Setting: A Himalayan stone hearthroom on a winter holiday evening has an entry door and low receiving stool at the left, a recessed window bench in the center, an iron stove and low branch display at the right, wool runners over slate, amber wall lanterns, and lightly falling snow beyond the blue window.
00:00-00:03, Medium Close-Up (chest up), Eye Level. In frame: Papa Yeti, and no one else. Papa Yeti stands on the right third by the low branch display, holding the wooden star by its loop at chest height in a five-fingered hand, wearing a gentle closed-mouth smile with soft, warm eyes as he looks left at the gift giver off-screen against a still slate wall. Papa Yeti slips the loop of the carved star onto the chest-height branch tip with his five-fingered hand, keeping his gentle closed-mouth smile with soft, warm eyes. Static from rest. Light: soft amber stove-side lantern key from upper right, cool window rim on the fur and clear air around Papa Yeti, honey and blue, tender, shallow focus.
00:03-00:05, Medium Shot (waist up), Low Angle. In frame: Babu Yeti, and no one else. Babu Yeti on the left third nests one comically small empty market basket into a broad empty basket using a five-fingered hand, a cute playful smile as it sits inside the rim. Static at basket height. Light: soft amber bench-side lantern key and a cool window rim on the fur with clear air around Babu Yeti, honey and slate, reassuring, shallow focus.
00:05-00:07, Insert (tiny wicker lid and wooden peg), High Angle. In frame: Babu Yeti, and no one else. From the left third Babu Yeti's five-fingered hand balances the same smooth tally peg across the center of the tiny lid. Static above the nested baskets. Light: soft amber lantern key from above, cool rim on the wrist fur and clear air around Babu Yeti, honey and woven straw, shallow focus.
00:07-00:10, Full Shot (head to feet of all three subjects), Eye Level. In frame: Mama Yeti, Babu Yeti, and Papa Yeti, and no one else. Mama Yeti on the left third and Papa Yeti on the right third look down toward the tiny lidded basket at the feet of Babu Yeti in the center on the same floor plane, both with a gentle closed-mouth smile with soft, warm eyes and Babu Yeti with a cute playful smile, his curl reaching only to their bellies. Babu Yeti looks up with the same cute playful smile, with the carved star and bell visible on the low display at the side of the gathered family. Static, ending on a held frame. Light: soft amber wall lantern key from upper right, cool window rim on the fur and clear air around Papa Yeti, Mama Yeti, and Babu Yeti, hearth gold and slate blue, settled, deep focus.
Sound: The same gently rocking plucked fiddle, bassoon, and brushed frame drum continue under the star and the little basket. Give the tally peg a single light fiddle pluck and let the final family shot rest on slow warm fiddle and bassoon. Hear a wool loop rasp against the branch, wicker nesting softly, a wooden click, and the stove's low crackle. No dialogue, no lyrics.
Avoid: photorealistic humans, scary monsters, horror elements, flat lighting, extra Yetis, and, on any Yeti, human skin, visible pores, sharp teeth, sharp claws, hands with three or four fingers, animal paws, white or grey fur, an ape-like or gorilla-like body, clothing, hats, or accessories, on-screen text, captions, borders, split screens.
```

---

## Cover image

Babu spreads his hands across the draped alcove while the wicker rims give his hiding place away.

Cover references: The canonical Babu Yeti portrait (`references/characters/babu-yeti.png`) is absent from this checkout. The full character lock below supplies the text reference.

Image prompt:

```text
Create image: Horizontal 16:9 aspect ratio, full-frame widescreen composition. An eye-level Full Shot of Babu Yeti trying to hide the holiday haul, with Babu and the exposed wicker rims large enough to read at thumbnail size.
3D animated premium shot, high-quality 3D CGI rendering, ultra-realistic soft fur texture, cinematic lighting, soft warm illumination highlighting individual strands of fur.
Cast: @Babu Yeti.
Environment: A Himalayan stone hearthroom on a winter holiday evening, with slate underfoot, an amber wall lantern, and lightly falling snow beyond the blue window over a recessed wooden bench. A russet wool runner hangs over most of a pile of lidded wicker market baskets beneath the bench, leaving two rounded rims and the last broad closed basket visible.
Lighting: Cool window side key from upper left, soft bounced amber fill from the stone floor, and a warm wall-lantern rim on the fur, with clear air around Babu Yeti. Blue winter light against russet wool and honey-colored wicker gives the attempt a quietly comic tension. Deep focus across the face, hands, and baskets.
On the left third, beside the exposed basket rims, Babu Yeti: a stylized, friendly 3D animated small baby Yeti rendered in high-quality 3D CGI with ultra-realistic, soft, individually stranded fur, matching his canonical portrait exactly. He is covered in thick, fluffy, vibrant mint-green fur, one solid mint-green colour from head to toe, with a smooth, slightly matte pale mint-green face with a soft rosy blush on the cheeks and pale mint-green hands and feet that blend naturally into the fur. He has a small, soft, rounded baby silhouette with a thick fluffy ruff of fur around his neck, a fluffy round tummy, long heavy arms for his size, short chubby legs, and proportionately large rounded feet; he is about half the height of a grown-up Yeti: when he stands beside one, the top of his head, curl included, reaches only to the grown-up's belly, never to the grown-up's chest or shoulders. His oversized, smooth, rounded, fully furred head is large in proportion to his body to show his youth, with a wide, soft face, full rounded cheeks, and a broad pale-green muzzle, oversized glossy cartoon eyes with dark pupils, blue-grey irises with bright sparkling catchlights, and clean white sclera, dark green-grey, thick, soft-edged, gently arched eyebrows, and a rounded button nose in a soft grey-green slightly darker than his face. When his mouth is open it shows clean, square, rounded white teeth with one slightly taller, blunt, rounded corner tooth at each end. His fur is short and tidy on the forehead and face, and full and rounded around the cheeks, jaw, chest, shoulders, tummy, forearms, and legs, with a fluffy fullness around the lower cheeks and jaw and no beard shape. On top of his head the fur sweeps up into a single curly tuft of mint-green fur, one distinct soft spiral curl; the tuft is the only thing on his head. His hands are soft, chunky, stylized cartoon hands shaped like human hands, each with a thumb and four short, rounded fingers, five separate fingers on every hand, and his feet are broad, stylized cartoon feet with five short, separate, rounded toes on each foot; no claws, never three or four fingers, never animal paws. He has no tail. He wears nothing but his own fur. Always generate the exact same individual with identical facial identity, facial geometry, age, fur colour, face, hand, and foot shade, tuft, body proportions, and distinguishing features, so he is recognisably the same Babu Yeti in every generation and not a replacement, a sibling, an alternate design, a generic baby Yeti, or merely a similar green baby Yeti; expressions move only his eyebrows, eyelids, cheeks, and mouth, and no expression, pose, lighting, or camera angle alters his face shape, eye spacing, muzzle, nose, proportions, size, or colour. Do not reinterpret, redesign, replace, merge, beautify, age, de-age, or create an alternate version of this character. Never give him teal, lime, turquoise, blue, white, or grey fur, a second fur colour, patches, horns, antlers, spikes, bumps, a hat or headwear, clothing, a nappy, accessories, adult proportions, a grown-up size, sharp or pointed teeth, fangs, claws, merged, missing, or extra fingers or toes, human skin, visible pores, a tail, or an ape-like, realistic-animal, or monstrous look, never give him the blue Yeti's messy tuft or the pink Yeti's side-swept wave tuft, and never adultify or humanise him.
Expressions: Babu Yeti, determined face with a small furrowed brow and mouth pressed shut, no smile.
In frame: Babu Yeti, and no one else.
Avoid: photorealistic humans, scary monsters, horror elements, flat lighting, extra Yetis, and, on any Yeti, human skin, visible pores, sharp teeth, sharp claws, hands with three or four fingers, animal paws, white or grey fur, an ape-like or gorilla-like body, clothing, hats, or accessories.
Action: In one frozen instant, Babu Yeti faces three-quarters right with both five-fingered hands spread at chest height in front of the draped stash. His face and fingers silhouette against the russet cloth. The broad closed basket and two uncovered wicker rims sit to his right, with the lit stove area receding at the edge.
No text, title, letters, numbers, logos, captions, signatures, watermarks, borders, or split-screen panels.
```

---

## Cover image - 9:16 vertical

The attempted cover-up in portrait, with the blue window stacked above Babu and the basket rims visible at his elbow.

Cover references: The canonical Babu Yeti portrait (`references/characters/babu-yeti.png`) is absent from this checkout. The full character lock below supplies the text reference.

Image prompt:

```text
Create image: Vertical 9:16 aspect ratio, full-frame portrait composition. An eye-level Full Shot of Babu Yeti trying to hide the holiday haul, with his face, curl, spread hands, and the exposed rims comfortably inside the central area and the bottom tenth reserved for quiet slate and wool runner.
3D animated premium shot, high-quality 3D CGI rendering, ultra-realistic soft fur texture, cinematic lighting, soft warm illumination highlighting individual strands of fur.
Cast: @Babu Yeti.
Environment: A Himalayan stone hearthroom on a winter holiday evening, with slate underfoot, an amber wall lantern, and lightly falling snow beyond the blue window over a recessed wooden bench. A russet wool runner hangs over most of a pile of lidded wicker market baskets beneath the bench, leaving two rounded rims and the last broad closed basket visible.
Lighting: Cool window side key from upper left, soft bounced amber fill from the stone floor, and a warm wall-lantern rim on the fur, with clear air around Babu Yeti. Blue winter light against russet wool and honey-colored wicker gives the attempt a quietly comic tension. Deep focus across the face, hands, and baskets.
In the lower center, beneath the tall window, Babu Yeti: a stylized, friendly 3D animated small baby Yeti rendered in high-quality 3D CGI with ultra-realistic, soft, individually stranded fur, matching his canonical portrait exactly. He is covered in thick, fluffy, vibrant mint-green fur, one solid mint-green colour from head to toe, with a smooth, slightly matte pale mint-green face with a soft rosy blush on the cheeks and pale mint-green hands and feet that blend naturally into the fur. He has a small, soft, rounded baby silhouette with a thick fluffy ruff of fur around his neck, a fluffy round tummy, long heavy arms for his size, short chubby legs, and proportionately large rounded feet; he is about half the height of a grown-up Yeti: when he stands beside one, the top of his head, curl included, reaches only to the grown-up's belly, never to the grown-up's chest or shoulders. His oversized, smooth, rounded, fully furred head is large in proportion to his body to show his youth, with a wide, soft face, full rounded cheeks, and a broad pale-green muzzle, oversized glossy cartoon eyes with dark pupils, blue-grey irises with bright sparkling catchlights, and clean white sclera, dark green-grey, thick, soft-edged, gently arched eyebrows, and a rounded button nose in a soft grey-green slightly darker than his face. When his mouth is open it shows clean, square, rounded white teeth with one slightly taller, blunt, rounded corner tooth at each end. His fur is short and tidy on the forehead and face, and full and rounded around the cheeks, jaw, chest, shoulders, tummy, forearms, and legs, with a fluffy fullness around the lower cheeks and jaw and no beard shape. On top of his head the fur sweeps up into a single curly tuft of mint-green fur, one distinct soft spiral curl; the tuft is the only thing on his head. His hands are soft, chunky, stylized cartoon hands shaped like human hands, each with a thumb and four short, rounded fingers, five separate fingers on every hand, and his feet are broad, stylized cartoon feet with five short, separate, rounded toes on each foot; no claws, never three or four fingers, never animal paws. He has no tail. He wears nothing but his own fur. Always generate the exact same individual with identical facial identity, facial geometry, age, fur colour, face, hand, and foot shade, tuft, body proportions, and distinguishing features, so he is recognisably the same Babu Yeti in every generation and not a replacement, a sibling, an alternate design, a generic baby Yeti, or merely a similar green baby Yeti; expressions move only his eyebrows, eyelids, cheeks, and mouth, and no expression, pose, lighting, or camera angle alters his face shape, eye spacing, muzzle, nose, proportions, size, or colour. Do not reinterpret, redesign, replace, merge, beautify, age, de-age, or create an alternate version of this character. Never give him teal, lime, turquoise, blue, white, or grey fur, a second fur colour, patches, horns, antlers, spikes, bumps, a hat or headwear, clothing, a nappy, accessories, adult proportions, a grown-up size, sharp or pointed teeth, fangs, claws, merged, missing, or extra fingers or toes, human skin, visible pores, a tail, or an ape-like, realistic-animal, or monstrous look, never give him the blue Yeti's messy tuft or the pink Yeti's side-swept wave tuft, and never adultify or humanise him.
Expressions: Babu Yeti, determined face with a small furrowed brow and mouth pressed shut, no smile.
In frame: Babu Yeti, and no one else.
Avoid: photorealistic humans, scary monsters, horror elements, flat lighting, extra Yetis, and, on any Yeti, human skin, visible pores, sharp teeth, sharp claws, hands with three or four fingers, animal paws, white or grey fur, an ape-like or gorilla-like body, clothing, hats, or accessories.
Action: In one frozen instant, Babu Yeti faces three-quarters right with both five-fingered hands spread at chest height in front of the draped stash, his exposed curl and hands held away from the frame edges. The uncovered wicker rims climb behind one elbow, the broad closed basket sits beside him, and the window rises above the scene.
No text, title, letters, numbers, logos, captions, signatures, watermarks, borders, or split-screen panels.
```
