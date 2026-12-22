# How the automatic watch works, and what the model is based on

The model is a generic, unbranded movement. It is not a copy of any real calibre. These notes say what was checked against a source, what was calculated, and what is a design choice.

## The power path

1. **Rotor.** A half disc with a heavy rim swings on a ball bearing as the wrist moves ([Rolex, perpetual rotor](https://www.rolex.com/en-ca/watchmaking/features/movements/perpetual-rotor); [Wikipedia, Automatic watch](https://en.wikipedia.org/wiki/Automatic_watch)).
2. **Reversing wheels.** Two gears that touch always turn opposite ways, but a spring can only be wound one way. Each reversing wheel holds a one-way clutch, so one of the two always drives ([Rolex, reversing wheels](https://www.rolex.com/en-au/watchmaking/features/movements/reversing-wheels); [SJX, winding efficiency](https://watchesbysjx.com/2026/07/automatic-winding-efficiency.html)).
3. **Reduction and ratchet wheel.** They trade speed for force. SJX quotes textbook ratios of 110 to 180 rotor turns for one turn of the ratchet wheel. The ratchet wheel sits on the barrel arbor and tightens the spring from the inside.
4. **Barrel.** The outer end of the spring is held to the barrel wall only by friction, through a "bridle". When the spring is full it slides, so the watch cannot be overwound ([Wikipedia](https://en.wikipedia.org/wiki/Automatic_watch)).
5. **Going train.** Barrel, centre wheel, third wheel, fourth wheel, escape wheel. Large wheels drive small pinions, so each one is faster and weaker than the last ([Wikipedia, Wheel train](https://en.wikipedia.org/wiki/Wheel_train)).
6. **Escapement.** The pallet fork lets the escape wheel move half a tooth per swing and passes a small push to the balance. With 15 teeth the wheel moves 12 degrees each time, the two rubies stand 60 degrees apart (two and a half tooth spaces), and the fork turns about 10 degrees in all ([Playtner, An Analysis of the Lever Escapement, 1910](https://www.gutenberg.org/ebooks/21978)).
7. **Balance.** A balance spring returns it each time. The balance only touches the fork inside the "lift angle", typically 50 degrees ([ETA 2824-2 technical sheet](https://shopb2b.eta.ch/technicaldocuments/index/pdf/id/1883)).
8. **Motion works.** The cannon pinion turns with the centre wheel. The minute wheel and hour wheel slow it 12 to 1 for the hour hand ([Worn & Wound, the wheel train](https://wornandwound.com/watchmakers-bench-what-makes-it-tick-part-1-the-wheel-train/); [keyless works](https://wornandwound.com/watchmakers-bench-what-makes-it-tick-part-3-keyless-works-and-the-hand-setting-mechanism/)).

## Tooth counts in the model (calculated)

| Step | Teeth | Ratio |
|---|---|---|
| Rotor to reversing wheel | 12 : 30 | 2.5 slower |
| Reversing pinion to reduction wheel | 8 : 56 | 7 slower |
| Reduction pinion to ratchet wheel | 8 : 56 | 7 slower. All three: **122.5 to 1** |
| Barrel to centre pinion | 80 : 12 | centre turns once an hour, barrel once in 6 h 40 min |
| Centre to third pinion | 80 : 10 | 8 faster |
| Third to fourth pinion | 75 : 10 | 7.5 faster, so 60 in all: once a minute |
| Fourth to escape pinion | 84 : 7 | 12 faster: 12 turns a minute |
| Escape wheel | 15 | 12 turns x 15 teeth x 2 = 360 beats a minute = **21,600 an hour (3 Hz)** |
| Cannon pinion to minute wheel | 12 : 36 | 3 slower |
| Minute pinion to hour wheel | 10 : 40 | 4 slower, so **12 to 1** |

6.3 usable turns of the barrel x 6 h 40 min = 42 hours, the typical figure on ETA's sheet for the 2824-2.

One page gives the ETA 2824-2 train as 80/10, 75/10, 70/7. With a 15-tooth escape wheel that works out to 18,000 beats an hour, but ETA's own sheet says 28,800. The two do not fit, so those counts were not used. No maker's tooth counts could be confirmed.

## Rough version against the references

Checked against ETA's sheet (25.6 mm wide, 4.6 mm high) and photos of automatic movements on Wikimedia Commons, for example [this one](https://commons.wikimedia.org/wiki/File:Mechanics_movement_feinmechanik_wrist_watch_clock_automatic_gmt_master_gmt-932709.jpg!d.jpg).

Differences found, and what was done:

| Rough version | Real watches | Result |
|---|---|---|
| Rubies sat just outside the teeth and did not catch them | One ruby is always inside the tooth circle | Fixed: stones placed from the lock and lift angles, with a contact test |
| Lugs were thin hooks | Lugs grow out of the case and curve towards the wrist | Fixed |
| Rotor had large open windows | Mostly solid, with a few narrow slots | Fixed |
| No visible clutch in the reversing wheels | Small pawls or balls inside | Pawls shown through openings |
| Movement about twice as thick for its width | About 1 : 5.6 (ETA sheet) | Kept, so the layers can be seen |
| Setting wheels between the sliding pinion and the minute wheel are missing | Present in every watch that sets from the crown | Left out and not animated |
| No shock springs, regulator or calendar | Common | Left out to keep it readable |
| Centre seconds driven by an extra wheel on the third arbor | Used in some older movements; many modern ones put the fourth wheel in the centre | Design choice |

