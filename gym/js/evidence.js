// Made by tools/make_evidence.mjs from research/*.json. Do not edit by hand.
// EVIDENCE[id] = { why: one or two plain sentences, sure, thumb: 1 when it is a rule of thumb, by: authors and years, more: how many more sources, src: [[who and when, link]], n: the numbers }
export const EVIDENCE = {
 "sets-half": {
  "why": "A helping muscle gets some of the work. Counting it as half fitted the results of 67 studies best.",
  "sure": "moderate",
  "by": "Pelland and others 2026; Remmert and others 2026",
  "more": 0,
  "src": [
   [
    "Pelland and others, 2026",
    "https://doi.org/10.1007/s40279-025-02344-w"
   ],
   [
    "Remmert and others, 2026",
    "https://doi.org/10.1007/s40279-026-02590-6"
   ]
  ],
  "n": {
   "main": 1,
   "help": 0.5
  }
 },
 "sets-growth": {
  "why": "More sets grow more muscle, but each extra set adds less. The first sets count most.",
  "sure": "strong",
  "by": "Pelland and others 2026; Currier and others 2026",
  "more": 0,
  "src": [
   [
    "Pelland and others, 2026",
    "https://doi.org/10.1007/s40279-025-02344-w"
   ],
   [
    "Currier and others, 2026",
    "https://doi.org/10.1249/MSS.0000000000003897"
   ]
  ],
  "n": {
   "min": 4,
   "tiers": [
    4,
    10,
    18,
    29,
    42
   ]
  }
 },
 "sets-level": {
  "why": "Few sets already work when you start. The borders between the levels are a rule of thumb of this app.",
  "sure": "weak",
  "thumb": 1,
  "by": "Pelland and others 2026; Currier and others 2026",
  "more": 0,
  "src": [
   [
    "Pelland and others, 2026",
    "https://doi.org/10.1007/s40279-025-02344-w"
   ],
   [
    "Currier and others, 2026",
    "https://doi.org/10.1249/MSS.0000000000003897"
   ]
  ],
  "n": {
   "new": [
    4,
    8
   ],
   "early": [
    6,
    12
   ],
   "middle": [
    8,
    16
   ],
   "long": [
    10,
    20
   ],
   "unknown": [
    6,
    12
   ]
  }
 },
 "sets-session": {
  "why": "Beyond about 11 sets for a muscle on one day, studies found no clear extra growth. It is better to spread them.",
  "sure": "moderate",
  "by": "Remmert and others 2026",
  "more": 0,
  "src": [
   [
    "Remmert and others, 2026",
    "https://doi.org/10.1007/s40279-026-02590-6"
   ]
  ],
  "n": {
   "max": 11
  }
 },
 "sets-strength": {
  "why": "Strength in a lift comes from doing that lift heavy, often and first. A few good sets do most of it.",
  "sure": "strong",
  "by": "Pelland and others 2026; Currier and others 2026; Androulakis-Korakakis and others 2021",
  "more": 0,
  "src": [
   [
    "Pelland and others, 2026",
    "https://doi.org/10.1007/s40279-025-02344-w"
   ],
   [
    "Currier and others, 2026",
    "https://doi.org/10.1249/MSS.0000000000003897"
   ],
   [
    "Androulakis-Korakakis and others, 2021",
    "https://doi.org/10.3389/fspor.2021.713655"
   ]
  ],
  "n": {
   "min": 1,
   "efficient": [
    2,
    4
   ],
   "days": 2
  }
 },
 "days-muscle": {
  "why": "What counts for muscle is the number of sets in the week. How you spread them is up to you.",
  "sure": "strong",
  "by": "Schoenfeld and others 2019; Pelland and others 2026; Grgic and others 2018",
  "more": 0,
  "src": [
   [
    "Schoenfeld and others, 2019",
    "https://doi.org/10.1080/02640414.2018.1555906"
   ],
   [
    "Pelland and others, 2026",
    "https://doi.org/10.1007/s40279-025-02344-w"
   ],
   [
    "Grgic and others, 2018",
    "https://doi.org/10.1007/s40279-018-0872-x"
   ]
  ]
 },
 "rest-length": {
  "why": "With enough rest you can do more reps in the next set. For growth, more than 60 seconds was slightly better.",
  "sure": "moderate",
  "by": "Singer and others 2024; Grgic and others 2018; Men and others 2026",
  "more": 0,
  "src": [
   [
    "Singer and others, 2024",
    "https://doi.org/10.3389/fspor.2024.1429789"
   ],
   [
    "Grgic and others, 2018",
    "https://doi.org/10.1007/s40279-017-0788-x"
   ],
   [
    "Men and others, 2026",
    "https://doi.org/10.3389/fphys.2026.2032957"
   ]
  ],
  "n": {
   "seconds": {
    "new": [
     120,
     75
    ],
    "early": [
     120,
     75
    ],
    "middle": [
     150,
     90
    ],
    "long": [
     180,
     90
    ],
    "unknown": [
     120,
     90
    ]
   },
   "heavy": 180,
   "floor": 60
  }
 },
 "rest-short": {
  "why": "One minute instead of three cost trained lifters about a third of their reps on the bench press.",
  "sure": "moderate",
  "by": "Senna and others 2016; Grgic and others 2018; Men and others 2026",
  "more": 0,
  "src": [
   [
    "Senna and others, 2016",
    "https://doi.org/10.1519/JSC.0000000000001142"
   ],
   [
    "Grgic and others, 2018",
    "https://doi.org/10.1007/s40279-017-0788-x"
   ],
   [
    "Men and others, 2026",
    "https://doi.org/10.3389/fphys.2026.2032957"
   ]
  ],
  "n": {
   "floor": 60,
   "small": 60,
   "big": {
    "new": 90,
    "early": 90,
    "middle": 120,
    "long": 120,
    "unknown": 120
   }
  }
 },
 "short-minimum": {
  "why": "Trained people got stronger and bigger with one set of each exercise, twice a week.",
  "sure": "strong",
  "by": "Hermann and others 2025; Androulakis-Korakakis and others 2020; Schoenfeld and others 2019",
  "more": 0,
  "src": [
   [
    "Hermann and others, 2025",
    "https://doi.org/10.1249/MSS.0000000000003728"
   ],
   [
    "Androulakis-Korakakis and others, 2020",
    "https://doi.org/10.1007/s40279-019-01236-0"
   ],
   [
    "Schoenfeld and others, 2019",
    "https://doi.org/10.1249/MSS.0000000000001764"
   ]
  ],
  "n": {
   "sets": 1,
   "week": 4
  }
 },
 "short-keep": {
  "why": "The first set of a lift gives the most, and big lifts train several muscles at once. The order itself is a rule of thumb.",
  "sure": "weak",
  "thumb": 1,
  "by": "Iversen and others 2021; Pelland and others 2026",
  "more": 0,
  "src": [
   [
    "Iversen and others, 2021",
    "https://doi.org/10.1007/s40279-021-01490-1"
   ],
   [
    "Pelland and others, 2026",
    "https://doi.org/10.1007/s40279-025-02344-w"
   ]
  ]
 },
 "short-pairs": {
  "why": "Pairs saved about a third of the time in studies, with the same number of reps. They feel harder.",
  "sure": "strong",
  "by": "Zhang and others 2025",
  "more": 0,
  "src": [
   [
    "Zhang and others, 2025",
    "https://doi.org/10.1007/s40279-025-02176-8"
   ]
  ],
  "n": {
   "timeSaved": 0.37
  }
 },
 "short-drops": {
  "why": "Drop sets grew muscle about as well as normal sets, in less time.",
  "sure": "moderate",
  "by": "Sødal and others 2023; Iversen and others 2021",
  "more": 0,
  "src": [
   [
    "Sødal and others, 2023",
    "https://doi.org/10.1186/s40798-023-00620-5"
   ],
   [
    "Iversen and others, 2021",
    "https://doi.org/10.1007/s40279-021-01490-1"
   ]
  ]
 },
 "short-ok": {
  "why": "Young adults kept their muscle for 32 weeks with a ninth of their usual training. Older people needed more.",
  "sure": "moderate",
  "by": "Bickel and others 2011",
  "more": 0,
  "src": [
   [
    "Bickel and others, 2011",
    "https://doi.org/10.1249/MSS.0b013e318207c15d"
   ]
  ]
 },
 "deload": {
  "why": "Many athletes take a lighter week. In trials it did not cost muscle and did not build more.",
  "sure": "weak",
  "thumb": 1,
  "by": "Coleman and others 2024; Pancar and others 2026; Rogerson and others 2024",
  "more": 0,
  "src": [
   [
    "Coleman and others, 2024",
    "https://doi.org/10.7717/peerj.16777"
   ],
   [
    "Pancar and others, 2026",
    "https://doi.org/10.1038/s41598-026-40612-5"
   ],
   [
    "Rogerson and others, 2024",
    "https://doi.org/10.1186/s40798-024-00691-y"
   ]
  ],
  "n": {
   "weeks": 6,
   "days": 7,
   "sets": -1,
   "weight": 0.9
  }
 },
 "break-loss": {
  "why": "After 10 weeks without training, beginners had lost only about 5% on the leg press.",
  "sure": "moderate",
  "by": "Räntilä and others 2025; Hwang and others 2017; Kraemer and others 2002",
  "more": 1,
  "src": [
   [
    "Räntilä and others, 2025",
    "https://doi.org/10.1002/ejsc.70095"
   ],
   [
    "Hwang and others, 2017",
    "https://doi.org/10.1519/JSC.0000000000001807"
   ],
   [
    "Kraemer and others, 2002",
    "https://pubmed.ncbi.nlm.nih.gov/12173951/"
   ],
   [
    "McMaster and others, 2013",
    "https://doi.org/10.1007/s40279-013-0031-3"
   ]
  ],
  "n": {
   "weeks10": -0.054
  }
 },
 "break-return": {
  "why": "Most of your strength most likely stays, but the first workouts back can make you sore. The exact steps are a rule of thumb.",
  "sure": "weak",
  "thumb": 1,
  "by": "Räntilä and others 2025; Halonen and others 2024; CSCCa and NSCA 2019",
  "more": 0,
  "src": [
   [
    "Räntilä and others, 2025",
    "https://doi.org/10.1002/ejsc.70095"
   ],
   [
    "Halonen and others, 2024",
    "https://doi.org/10.1111/sms.14739"
   ],
   [
    "CSCCa and NSCA, 2019",
    "https://doi.org/10.1519/SSC.0000000000000477"
   ]
  ],
  "n": {
   "steps": [
    {
     "days": 14,
     "weight": 1,
     "sets": 0
    },
    {
     "days": 27,
     "weight": 1,
     "sets": -1
    },
    {
     "days": 69,
     "weight": 0.9,
     "sets": -1
    },
    {
     "days": 181,
     "weight": 0.85,
     "sets": -1
    },
    {
     "days": null,
     "weight": null,
     "sets": -1
    }
   ]
  }
 },
 "plan-split": {
  "why": "14 studies compared both. With the same number of sets, strength and size were the same.",
  "sure": "strong",
  "by": "Ramos-Campo and others 2024",
  "more": 0,
  "src": [
   [
    "Ramos-Campo and others, 2024",
    "https://doi.org/10.1519/JSC.0000000000004774"
   ]
  ]
 },
 "plan-sets": {
  "why": "Four sets a week were the smallest amount with clear growth.",
  "sure": "moderate",
  "by": "Pelland and others 2026; Remmert and others 2026",
  "more": 0,
  "src": [
   [
    "Pelland and others, 2026",
    "https://doi.org/10.1007/s40279-025-02344-w"
   ],
   [
    "Remmert and others, 2026",
    "https://doi.org/10.1007/s40279-026-02590-6"
   ]
  ],
  "n": {
   "min": 4,
   "session": 11
  }
 },
 "plan-rest-days": {
  "why": "Three days in a row made people as strong as three spread days, in two small studies.",
  "sure": "moderate",
  "by": "da Silva Carvalho and Rodrigues Santos 2018; Yang and others 2018",
  "more": 0,
  "src": [
   [
    "da Silva Carvalho and Rodrigues Santos, 2018",
    "https://doi.org/10.23736/S0022-4707.16.06660-3"
   ],
   [
    "Yang and others, 2018",
    "https://doi.org/10.3389/fphys.2018.00725"
   ]
  ]
 },
 "plan-order": {
  "why": "You gain most strength in what you do first. For muscle size the order made no difference.",
  "sure": "moderate",
  "by": "Nunes and others 2021",
  "more": 0,
  "src": [
   [
    "Nunes and others, 2021",
    "https://doi.org/10.1080/17461391.2020.1733672"
   ]
  ]
 },
 "plan-reps": {
  "why": "Heavy sets build more strength. For size, light and heavy weights work alike when the set is hard.",
  "sure": "moderate",
  "by": "American College of Sports Medicine 2009; Lopez and others 2021; Currier and others 2026",
  "more": 0,
  "src": [
   [
    "American College of Sports Medicine, 2009",
    "https://doi.org/10.1249/MSS.0b013e3181915670"
   ],
   [
    "Lopez and others, 2021",
    "https://doi.org/10.1249/MSS.0000000000002585"
   ],
   [
    "Currier and others, 2026",
    "https://doi.org/10.1249/MSS.0000000000003897"
   ]
  ],
  "n": {
   "new": [
    8,
    12
   ],
   "early": [
    8,
    12
   ],
   "main": [
    5,
    8
   ],
   "rest": [
    8,
    15
   ]
  }
 },
 "progress": {
  "why": "Adding reps and adding weight worked equally well in a study with trained people.",
  "sure": "moderate",
  "by": "Plotkin and others 2022; American College of Sports Medicine 2009",
  "more": 0,
  "src": [
   [
    "Plotkin and others, 2022",
    "https://doi.org/10.7717/peerj.14142"
   ],
   [
    "American College of Sports Medicine, 2009",
    "https://doi.org/10.1249/MSS.0b013e3181915670"
   ]
  ],
  "n": {
   "stepMin": 0.02,
   "stepMax": 0.1,
   "extraReps": 2
  }
 },
 "goal-pace": {
  "why": "People get stronger quickly at first and slowly later. The line follows studies with beginners and with powerlifters.",
  "sure": "moderate",
  "by": "Steele and others 2023; Räntilä and others 2025; Latella and others 2024",
  "more": 1,
  "src": [
   [
    "Steele and others, 2023",
    "https://doi.org/10.1080/02701367.2022.2070592"
   ],
   [
    "Räntilä and others, 2025",
    "https://doi.org/10.1002/ejsc.70095"
   ],
   [
    "Latella and others, 2024",
    "https://doi.org/10.1007/s40279-023-01962-6"
   ],
   [
    "McMaster and others, 2013",
    "https://doi.org/10.1007/s40279-013-0031-3"
   ]
  ],
  "n": {
   "a": {
    "new": 10,
    "early": 7,
    "middle": 5,
    "long": 2.5,
    "unknown": 5
   }
  }
 },
 "reps-size": {
  "why": "28 studies: light, medium and heavy weights built the same muscle when the sets were hard.",
  "sure": "strong",
  "by": "Lopez and others 2021; Schoenfeld and others 2017",
  "more": 0,
  "src": [
   [
    "Lopez and others, 2021",
    "https://doi.org/10.1249/MSS.0000000000002585"
   ],
   [
    "Schoenfeld and others, 2017",
    "https://doi.org/10.1519/JSC.0000000000002200"
   ]
  ],
  "n": {
   "range": [
    5,
    30
   ],
   "offer": [
    6,
    15
   ]
  }
 },
 "reps-strength": {
  "why": "Heavy sets built clearly more strength than light ones.",
  "sure": "strong",
  "by": "Lopez and others 2021; Schoenfeld and others 2017; Currier and others 2026",
  "more": 0,
  "src": [
   [
    "Lopez and others, 2021",
    "https://doi.org/10.1249/MSS.0000000000002585"
   ],
   [
    "Schoenfeld and others, 2017",
    "https://doi.org/10.1519/JSC.0000000000002200"
   ],
   [
    "Currier and others, 2026",
    "https://doi.org/10.1249/MSS.0000000000003897"
   ]
  ],
  "n": {
   "reps": 8,
   "load": 0.8
  }
 },
 "effort": {
  "why": "Strength grows as well with reps left. For size, closer to the end is a little better, but the very end is not needed.",
  "sure": "moderate",
  "by": "Robinson and others 2024; Grgic and others 2022; Currier and others 2026",
  "more": 0,
  "src": [
   [
    "Robinson and others, 2024",
    "https://doi.org/10.1007/s40279-024-02069-2"
   ],
   [
    "Grgic and others, 2022",
    "https://doi.org/10.1016/j.jshs.2021.01.007"
   ],
   [
    "Currier and others, 2026",
    "https://doi.org/10.1249/MSS.0000000000003897"
   ]
  ],
  "n": {
   "big": {
    "new": [
     3,
     4
    ],
    "early": [
     2,
     3
    ],
    "middle": [
     1,
     3
    ],
    "long": [
     1,
     3
    ],
    "unknown": [
     2,
     3
    ]
   },
   "small": {
    "new": [
     2,
     3
    ],
    "early": [
     1,
     3
    ],
    "middle": [
     0,
     2
    ],
    "long": [
     0,
     2
    ],
    "unknown": [
     1,
     3
    ]
   }
  }
 },
 "effort-accuracy": {
  "why": "People guess about one rep too few, also with experience. So the app uses groups, not exact numbers.",
  "sure": "moderate",
  "by": "Halperin and others 2022; Refalo and others 2024; Remmert and others 2023",
  "more": 0,
  "src": [
   [
    "Halperin and others, 2022",
    "https://doi.org/10.1007/s40279-021-01559-x"
   ],
   [
    "Refalo and others, 2024",
    "https://doi.org/10.1519/JSC.0000000000004653"
   ],
   [
    "Remmert and others, 2023",
    "https://doi.org/10.1177/00315125231189098"
   ]
  ],
  "n": {
   "error": 1,
   "roughAbove": 12
  }
 },
 "noise": {
  "why": "The same people, tested twice without training between, differed by 3 to 6%. One bad day means nothing.",
  "sure": "moderate",
  "by": "Grgic and others 2020; Ocaña-García and others 2026",
  "more": 0,
  "src": [
   [
    "Grgic and others, 2020",
    "https://doi.org/10.1186/s40798-020-00260-z"
   ],
   [
    "Ocaña-García and others, 2026",
    "https://doi.org/10.1519/JSC.0000000000005325"
   ]
  ],
  "n": {
   "cv": {
    "new": 5.5,
    "early": 5.5,
    "middle": 4,
    "long": 3.3,
    "unknown": 4.2
   },
   "ownMin": 2,
   "ownMax": 8,
   "ownFrom": 10
  }
 },
 "real-change": {
  "why": "Two single days can differ by chance. Averages of three days are steadier.",
  "sure": "moderate",
  "by": "Grgic and others 2020; Räntilä and others 2025",
  "more": 0,
  "src": [
   [
    "Grgic and others, 2020",
    "https://doi.org/10.1186/s40798-020-00260-z"
   ],
   [
    "Räntilä and others, 2025",
    "https://doi.org/10.1002/ejsc.70095"
   ]
  ],
  "n": {
   "three": {
    "new": 8.8,
    "early": 8.8,
    "middle": 6.4,
    "long": 5.3
   },
   "one": {
    "new": 15.2,
    "early": 15.2,
    "middle": 11.1,
    "long": 9.1
   },
   "formula": "1.96 * cv * sqrt(2 / n)"
  }
 },
 "plateau": {
  "why": "Lifts rise slowly and jump from day to day. Shorter waiting would alarm many people who are still improving. The weeks were calculated by this app from published numbers.",
  "sure": "weak",
  "thumb": 1,
  "by": "Grgic and others 2020; Steele and others 2023; Latella and others 2024",
  "more": 0,
  "src": [
   [
    "Grgic and others, 2020",
    "https://doi.org/10.1186/s40798-020-00260-z"
   ],
   [
    "Steele and others, 2023",
    "https://doi.org/10.1080/02701367.2022.2070592"
   ],
   [
    "Latella and others, 2024",
    "https://doi.org/10.1007/s40279-023-01962-6"
   ]
  ],
  "n": {
   "weeks": {
    "new": 6,
    "early": 6,
    "middle": 8,
    "long": 12,
    "unknown": 8
   },
   "workouts": 8,
   "before": 4,
   "maxGapDays": 14,
   "maxSlope": 0
  }
 },
 "stuck-change": {
  "why": "These things helped groups in studies. Whether one helps you, only your log can show.",
  "sure": "weak",
  "thumb": 1,
  "by": "Pelland and others 2026; Grgic and others 2018; Moesgaard and others 2022",
  "more": 1,
  "src": [
   [
    "Pelland and others, 2026",
    "https://doi.org/10.1007/s40279-025-02344-w"
   ],
   [
    "Grgic and others, 2018",
    "https://doi.org/10.1007/s40279-018-0872-x"
   ],
   [
    "Moesgaard and others, 2022",
    "https://doi.org/10.1007/s40279-021-01636-1"
   ],
   [
    "Barsuhn and others, 2025",
    "https://doi.org/10.1152/japplphysiol.00476.2024"
   ]
  ],
  "n": {
   "noMoreSetsFrom": 12
  }
 },
 "stuck-sets": {
  "why": "Trained men who added many sets gained no more than those who kept theirs.",
  "sure": "moderate",
  "by": "Barsuhn and others 2025; Lixandrão and others 2024; Pelland and others 2026",
  "more": 0,
  "src": [
   [
    "Barsuhn and others, 2025",
    "https://doi.org/10.1152/japplphysiol.00476.2024"
   ],
   [
    "Lixandrão and others, 2024",
    "https://doi.org/10.1152/japplphysiol.00670.2023"
   ],
   [
    "Pelland and others, 2026",
    "https://doi.org/10.1007/s40279-025-02344-w"
   ]
  ],
  "n": {
   "noMoreSetsFrom": 12
  }
 },
 "stuck-vary": {
  "why": "In trained people, changing weight and reps from day to day gave a bit more strength. For beginners it made no difference.",
  "sure": "weak",
  "by": "Moesgaard and others 2022",
  "more": 0,
  "src": [
   [
    "Moesgaard and others, 2022",
    "https://doi.org/10.1007/s40279-021-01636-1"
   ]
  ],
  "n": {
   "heavy": [
    4,
    6
   ],
   "light": [
    8,
    12
   ]
  }
 },
 "stuck-exercise": {
  "why": "Some planned change may help. Random change did not make people stronger, but it was more fun.",
  "sure": "weak",
  "by": "Kassiano and others 2022; Baz-Valle and others 2019",
  "more": 0,
  "src": [
   [
    "Kassiano and others, 2022",
    "https://doi.org/10.1519/JSC.0000000000004258"
   ],
   [
    "Baz-Valle and others, 2019",
    "https://doi.org/10.1371/journal.pone.0226989"
   ]
  ],
  "n": {
   "weeks": [
    6,
    8
   ]
  }
 },
 "stuck-follow": {
  "why": "Three weeks are too short: the gain is smaller than the difference between two days.",
  "sure": "weak",
  "thumb": 1,
  "by": "Grgic and others 2020",
  "more": 0,
  "src": [
   [
    "Grgic and others, 2020",
    "https://doi.org/10.1186/s40798-020-00260-z"
   ]
  ],
  "n": {
   "weeks": {
    "new": 6,
    "early": 6,
    "middle": 8,
    "long": 8,
    "unknown": 8
   }
  }
 },
 "time-of-day": {
  "why": "People are a little stronger in the evening. Those who train in the morning mostly catch up. Muscle and strength grow the same.",
  "sure": "moderate",
  "by": "Grgic and others 2019; Grgic 2026; Robles-González and others 2023",
  "more": 0,
  "src": [
   [
    "Grgic and others, 2019",
    "https://doi.org/10.1080/07420528.2019.1567524"
   ],
   [
    "Grgic, 2026",
    "https://doi.org/10.1016/j.jsams.2025.11.016"
   ],
   [
    "Robles-González and others, 2023",
    "https://doi.org/10.1080/17461391.2022.2038274"
   ]
  ]
 },
 "rest-days": {
  "why": "Right after hard sets you are weaker for a day or two. Over 7 and 12 weeks, days in a row gave the same strength.",
  "sure": "moderate",
  "by": "Morán-Navarro and others 2017; Yang and others 2018; da Silva Carvalho and Rodrigues Santos 2018",
  "more": 0,
  "src": [
   [
    "Morán-Navarro and others, 2017",
    "https://doi.org/10.1007/s00421-017-3725-7"
   ],
   [
    "Yang and others, 2018",
    "https://doi.org/10.3389/fphys.2018.00725"
   ],
   [
    "da Silva Carvalho and Rodrigues Santos, 2018",
    "https://doi.org/10.23736/S0022-4707.16.06660-3"
   ]
  ]
 },
 "place": {
  "why": "You are fresh at the start. What comes first improved most in studies.",
  "sure": "moderate",
  "by": "Nunes and others 2021",
  "more": 0,
  "src": [
   [
    "Nunes and others, 2021",
    "https://doi.org/10.1080/17461391.2020.1733672"
   ]
  ]
 },
 "conditions": {
  "why": "Your lifts jump by a few percent from day to day. With fewer workouts, chance alone often looks like a difference.",
  "sure": "moderate",
  "by": "Grgic and others 2020",
  "more": 0,
  "src": [
   [
    "Grgic and others, 2020",
    "https://doi.org/10.1186/s40798-020-00260-z"
   ]
  ],
  "n": {
   "each": 10,
   "weeks": 8,
   "window": 26,
   "minDiff": 2,
   "tLimit": "2.394 + 3.6/f + 7/f^2",
   "twice": true
  }
 },
 "a-reps": {
  "why": "Estimates get worse above about 10 reps, so longer sets are left out.",
  "sure": "strong",
  "by": "Reynolds and others 2006; García-Ramos and others 2021; Mayhew and others 2008",
  "more": 3,
  "src": [
   [
    "Reynolds JM, 2006",
    "https://doi.org/10.1519/R-15304.1"
   ],
   [
    "García-Ramos A, 2021",
    "https://doi.org/10.1177/1941738120977861"
   ],
   [
    "Mayhew JL, 2008",
    "https://doi.org/10.1519/JSC.0b013e31817b02ad"
   ],
   [
    "Brechue WF, 2009",
    "https://doi.org/10.1519/JSC.0b013e3181b1ae5f"
   ]
  ]
 },
 "a-range": {
  "why": "People differ in how many reps they can do with the same share of their max, so a single number would look more exact than it is.",
  "sure": "moderate",
  "by": "Nuzzo and others 2024; Reynolds and others 2006; Brechue and others 2012",
  "more": 3,
  "src": [
   [
    "Nuzzo JL, 2024",
    "https://doi.org/10.1007/s40279-023-01937-7"
   ],
   [
    "Reynolds JM, 2006",
    "https://doi.org/10.1519/R-15304.1"
   ],
   [
    "Brechue WF, 2012",
    "https://doi.org/10.1519/JSC.0b013e318225eee3"
   ],
   [
    "Kravitz L, 2003",
    "https://doi.org/10.1519/1533-4287(2003)017<0167:pormih>2.0.co;2"
   ]
  ],
  "n": {
   "range": {
    "r1": 0,
    "r2_5": 0.05,
    "r6_10": 0.08,
    "legMachine": [
     -0.15,
     0
    ]
   },
   "maxReps": 10
  }
 },
 "a-lifts": {
  "why": "People can do more reps on leg machines than on the bench with the same share of their max.",
  "sure": "moderate",
  "by": "Nuzzo and others 2024; Shimano and others 2006; Moses",
  "more": 1,
  "src": [
   [
    "Nuzzo JL, 2024",
    "https://doi.org/10.1007/s40279-023-01937-7"
   ],
   [
    "Shimano T, 2006",
    "https://doi.org/10.1519/R-18195.1"
   ]
  ]
 },
 "a-rir": {
  "why": "People usually have about one rep more left than they think, and guess better close to the end of a short set.",
  "sure": "moderate",
  "by": "Halperin and others 2022; Steele and others 2017; Refalo and others 2024",
  "more": 1,
  "src": [
   [
    "Halperin I, 2022",
    "https://doi.org/10.1007/s40279-021-01559-x"
   ],
   [
    "Steele J, 2017",
    "https://doi.org/10.7717/peerj.4105"
   ],
   [
    "Refalo MC, 2024",
    "https://doi.org/10.1519/JSC.0000000000004653"
   ],
   [
    "Zourdos MC, 2021",
    "https://doi.org/10.1519/JSC.0000000000002995"
   ]
  ]
 },
 "b-method": {
  "why": "Lifts that work alike go together, but the error for one person is often 10 to 25 %, so the app starts lower.",
  "sure": "weak",
  "by": "Wong del and others 2013; Ebben and others 2008; Ebben and others 2010",
  "more": 1,
  "src": [
   [
    "Wong del P, 2013",
    "https://pubmed.ncbi.nlm.nih.gov/24149723/"
   ],
   [
    "Ebben WP, 2008",
    "https://doi.org/10.1519/JSC.0b013e31818747c9"
   ],
   [
    "Ebben WP, 2010",
    "https://doi.org/10.1519/JSC.0b013e3181cbabd5"
   ],
   [
    "Glass SC, 2008",
    "https://doi.org/10.1519/JSC.0b013e31816a5b70"
   ]
  ]
 },
 "b-table": {
  "why": "These are the only pairs we found measured in studies, mostly with 11 to 32 people.",
  "sure": "weak",
  "by": "Saeterbakken and others 2011; Heinecke and others 2021; Cotterman and others 2005",
  "more": 6,
  "src": [
   [
    "Saeterbakken AH, 2011",
    "https://doi.org/10.1080/02640414.2010.543916"
   ],
   [
    "Heinecke ML, 2021",
    "https://doi.org/10.1519/JSC.0000000000003539"
   ],
   [
    "Cotterman ML, 2005",
    "https://doi.org/10.1519/14433.1"
   ],
   [
    "Saeterbakken AH, 2017",
    "https://doi.org/10.1515/hukin-2017-0047"
   ]
  ],
  "n": {
   "ratios": [
    {
     "from": "barbell bench press",
     "to": "dumbbell bench press (both dumbbells together)",
     "low": 0.83,
     "high": 0.97,
     "times": 0.75,
     "sure": "moderate",
     "note": "0.83 at a true max; about 0.97 when trained men did reps with the same total weight. Per hand = half.",
     "pmid": [
      "21225489",
      "33666593"
     ]
    },
    {
     "from": "dumbbell bench press (both together)",
     "to": "barbell bench press",
     "low": 1.03,
     "high": 1.2,
     "times": 0.95,
     "sure": "moderate",
     "note": "The same pair turned round. Start no higher than 0.95 because the bar can trap you.",
     "pmid": [
      "21225489",
      "33666593"
     ]
    },
    {
     "from": "barbell bench press",
     "to": "Smith machine bench press",
     "low": 0.78,
     "high": 0.97,
     "times": 0.75,
     "sure": "moderate",
     "note": "Regression: 0.95 x bench minus 6.76 kg. Smith bars differ in own weight: ask.",
     "pmid": [
      "15705030",
      "21225489"
     ]
    },
    {
     "from": "barbell bench press",
     "to": "incline barbell bench press",
     "low": 0.78,
     "high": 0.97,
     "times": 0.72,
     "sure": "weak",
     "note": "Trained pressers, wide grip: 18.5 to 21.5 % less. Active men at 45 degrees: only 3 % less. The two studies disagree, so take the low one.",
     "pmid": [
      "28713459",
      "40681852"
     ]
    },
    {
     "from": "barbell bench press",
     "to": "close-grip bench press",
     "low": 0.9,
     "high": 0.95,
     "times": 0.82,
     "sure": "weak",
     "note": "Medium and wide grip allowed 5.8 to 11.1 % more than narrow. 12 competitors.",
     "pmid": [
      "28713459"
     ]
    },
    {
     "from": "barbell bench press",
     "to": "seated or standing dumbbell shoulder press (both together)",
     "low": 0.5,
     "high": 0.61,
     "times": 0.42,
     "sure": "weak",
     "note": "6 reps against 6 reps: 0.42 x bench + 5.84 kg. The paper does not say if dumbbells are per hand; only the total makes sense, so this is our reading.",
     "pmid": [
      "24149723"
     ]
    },
    {
     "from": "barbell bench press",
     "to": "barbell biceps curl",
     "low": 0.42,
     "high": 0.54,
     "times": 0.36,
     "sure": "weak",
     "note": "6 against 6 reps: 0.33 x bench + 6.20 kg.",
     "pmid": [
      "24149723"
     ]
    },
    {
     "from": "barbell bench press",
     "to": "hammer curl (both together)",
     "low": 0.37,
     "high": 0.49,
     "times": 0.31,
     "sure": "weak",
     "note": "6 against 6 reps: 0.28 x bench + 6.30 kg. Per hand or total not said; total assumed.",
     "pmid": [
      "24149723"
     ]
    },
    {
     "from": "barbell bench press",
     "to": "overhead triceps extension with one dumbbell",
     "low": 0.31,
     "high": 0.32,
     "times": 0.25,
     "sure": "weak",
     "note": "6 against 6 reps: 0.33 x bench minus 0.60 kg.",
     "pmid": [
      "24149723"
     ]
    },
    {
     "from": "standing barbell shoulder press",
     "to": "standing dumbbell shoulder press (both together)",
     "low": 0.93,
     "high": 0.93,
     "times": 0.82,
     "sure": "moderate",
     "note": "About 7 % lower. 15 men.",
     "pmid": [
      "23096062"
     ]
    },
    {
     "from": "seated dumbbell shoulder press",
     "to": "standing dumbbell shoulder press",
     "low": 0.9,
     "high": 0.9,
     "times": 0.8,
     "sure": "moderate",
     "note": "About 10 % lower. 15 men.",
     "pmid": [
      "23096062"
     ]
    },
    {
     "from": "conventional deadlift",
     "to": "hex bar deadlift",
     "low": 1.06,
     "high": 1.06,
     "times": 0.9,
     "sure": "moderate",
     "note": "183 against 194 kg in 11 trained men.",
     "pmid": [
      "29910442"
     ]
    },
    {
     "from": "back squat",
     "to": "conventional deadlift",
     "low": 0.98,
     "high": 1.08,
     "times": 0.78,
     "sure": "weak",
     "note": "6 against 6 reps: 0.83 x squat + 14.92 kg, error 12.5 kg (13 to 19 %).",
     "pmid": [
      "18978614"
     ]
    },
    {
     "from": "back squat",
     "to": "barbell lunge",
     "low": 0.67,
     "high": 0.77,
     "times": 0.5,
     "sure": "weak",
     "note": "0.52 x squat + 14.82 kg, error 12.57 kg (19 to 27 %).",
     "pmid": [
      "18978614"
     ]
    },
    {
     "from": "back squat",
     "to": "step-up",
     "low": 0.53,
     "high": 0.56,
     "times": 0.4,
     "sure": "weak",
     "note": "0.50 x squat + 3.32 kg, error 9.58 kg (18 to 29 %).",
     "pmid": [
      "18978614"
     ]
    },
    {
     "from": "back squat",
     "to": "leg extension machine",
     "low": 0.58,
     "high": 0.64,
     "times": 0.42,
     "sure": "weak",
     "note": "0.48 x squat + 9.58 kg, error 10.26 kg (18 to 27 %), and machines differ on top.",
     "pmid": [
      "18978614"
     ]
    }
   ]
  }
 },
 "b-none": {
  "why": "No study gives a number for this pair, so the app does not make one up.",
  "sure": "none",
  "by": "Haugen and others 2023; Clark and others 2019; Baker and others 2004",
  "more": 0,
  "src": [
   [
    "Haugen ME, 2023",
    "https://doi.org/10.1186/s13102-023-00713-4"
   ],
   [
    "Clark DR, 2019",
    "https://doi.org/10.1519/JSC.0000000000002144"
   ],
   [
    "Baker DG, 2004",
    "https://doi.org/10.1519/R-12382.1"
   ]
  ]
 },
 "c-sets": {
  "why": "Rising sets are normal practice before heavy lifts. In studies with sets of about 10 reps, extra warm-up sets did not give more reps.",
  "sure": "moderate",
  "by": "Enes and others 2026; Ribeiro and others 2014; Ribeiro and others 2020",
  "more": 2,
  "src": [
   [
    "Enes A, 2026",
    "https://doi.org/10.1016/j.smhs.2025.08.002"
   ],
   [
    "Ribeiro AS, 2014",
    "https://doi.org/10.2466/25.29.PMS.119c17z7"
   ],
   [
    "Ribeiro B, 2020",
    "https://doi.org/10.3390/ijerph17186882"
   ],
   [
    "Souza D, 2024",
    "https://doi.org/10.7717/peerj.17347"
   ]
  ]
 },
 "c-general": {
  "why": "Health bodies advise 5 to 10 minutes of building up slowly. Studies on lifting itself show small and mixed effects.",
  "sure": "moderate",
  "by": "Barroso and others 2013; Abad and others 2011; Fradkin and others 2010",
  "more": 1,
  "src": [
   [
    "Barroso R, 2013",
    "https://doi.org/10.1519/JSC.0b013e3182606cd9"
   ],
   [
    "Abad CC, 2011",
    "https://doi.org/10.1519/JSC.0b013e3181e8611b"
   ],
   [
    "Fradkin AJ, 2010",
    "https://doi.org/10.1519/JSC.0b013e3181c643a0"
   ]
  ]
 },
 "c-stretch": {
  "why": "Long still stretches make muscles a little weaker for a short time. Short ones hardly matter.",
  "sure": "strong",
  "by": "Behm and others 2016; Simic and others 2013; Chaabene and others 2019",
  "more": 0,
  "src": [
   [
    "Behm DG, 2016",
    "https://doi.org/10.1139/apnm-2015-0235"
   ],
   [
    "Simic L, 2013",
    "https://doi.org/10.1111/j.1600-0838.2012.01444.x"
   ],
   [
    "Chaabene H, 2019",
    "https://doi.org/10.3389/fphys.2019.01468"
   ]
  ]
 },
 "c-injury": {
  "why": "The trials are about running and ball games, not about lifting weights.",
  "sure": "none",
  "by": "Fradkin and others 2006; McCrary and others 2015; Lauersen and others 2014",
  "more": 2,
  "src": [
   [
    "Fradkin AJ, 2006",
    "https://doi.org/10.1016/j.jsams.2006.03.026"
   ],
   [
    "McCrary JM, 2015",
    "https://doi.org/10.1136/bjsports-2014-094228"
   ],
   [
    "Lauersen JB, 2014",
    "https://doi.org/10.1136/bjsports-2013-092538"
   ],
   [
    "Small K, 2008",
    "https://doi.org/10.1080/15438620802310784"
   ]
  ]
 },
 "d-load": {
  "why": "Measured for the lower back, knee, shoulder and heel; for wrist, neck, upper back and elbow it is mostly reasoning.",
  "sure": "weak",
  "by": "Noteboom and others 2024; Westerhoff and others 2009; Kolber and others 2014",
  "more": 11,
  "src": [
   [
    "Noteboom L, 2024",
    "https://doi.org/10.3389/fphys.2024.1393235"
   ],
   [
    "Westerhoff P, 2009",
    "https://doi.org/10.1016/j.jbiomech.2009.05.035"
   ],
   [
    "Kolber MJ, 2014",
    "https://doi.org/10.1519/JSC.0000000000000250"
   ],
   [
    "Kolber MJ, 2013",
    "https://doi.org/10.1519/JSC.0b013e318269f776"
   ]
  ]
 },
 "d-common": {
  "why": "Reviews of lifting sports agree on these places, but most studies ask people to remember.",
  "sure": "moderate",
  "by": "Keogh and others 2017; Aasa and others 2017; Tung and others 2024",
  "more": 1,
  "src": [
   [
    "Keogh JW, 2017",
    "https://doi.org/10.1007/s40279-016-0575-0"
   ],
   [
    "Aasa U, 2017",
    "https://doi.org/10.1136/bjsports-2016-096037"
   ],
   [
    "Tung MJ, 2024",
    "https://doi.org/10.1136/bmjsem-2023-001884"
   ],
   [
    "Kolber MJ, 2010",
    "https://doi.org/10.1519/JSC.0b013e3181dc4330"
   ]
  ]
 },
 "d-stop": {
  "why": "These are the warning signs that official health services list.",
  "sure": "strong",
  "by": "NHS (UK) 2024; NHS (UK) 2026; NHS (UK) 2023",
  "more": 1,
  "src": []
 },
 "d-red": {
  "why": "Taken from the emergency lists of the British and American health services.",
  "sure": "strong",
  "by": "NHS (UK) 2023; NHS (UK) 2026; NHS (UK) 2024",
  "more": 2,
  "src": []
 },
 "e-level": {
  "why": "The American Heart Association advises lighter weights first and loads above 80 % only after about 6 months of regular training.",
  "sure": "moderate",
  "by": "Paluch and others 2024; Grgic and others 2020; Amdi and others 2026",
  "more": 2,
  "src": [
   [
    "Paluch AE, 2024",
    "https://doi.org/10.1161/CIR.0000000000001189"
   ],
   [
    "Grgic J, 2020",
    "https://doi.org/10.1186/s40798-020-00260-z"
   ],
   [
    "Amdi CH, 2026",
    "https://doi.org/10.1519/JSC.0000000000005591"
   ],
   [
    "Reynolds JM, 2006",
    "https://doi.org/10.1519/R-15304.1"
   ]
  ],
  "n": {
   "minWeeks": {
    "new": null,
    "mid": 8,
    "trained": 12
   },
   "minWorkouts": 6
  }
 },
 "e-steps": {
  "why": "These are the usual steps taught by the American strength coaches' association, with fewer heavy tries.",
  "sure": "moderate",
  "by": "Human Performance Resources by CHAMP (HPRC), Uniformed Services University (US) 2022; Szymanski and others; Matuszak and others 2003",
  "more": 1,
  "src": [
   [
    "Matuszak ME, 2003",
    "https://doi.org/10.1519/1533-4287(2003)017<0634:eorilo>2.0.co;2"
   ],
   [
    "Behm DG, 2016",
    "https://doi.org/10.1139/apnm-2015-0235"
   ]
  ],
  "n": {
   "maxTries": 3,
   "restSec": [
    180,
    300
   ],
   "jump": {
    "upper": [
     0.025,
     0.05
    ],
    "lower": [
     0.05,
     0.1
    ]
   }
  }
 },
 "e-spotter": {
  "why": "Most gym injuries seen in US emergency rooms came from weights falling on people, and people have died under a bar on the bench.",
  "sure": "moderate",
  "by": "Kerr and others 2010; Jumbelic 2007; Sheridan and others 2019",
  "more": 2,
  "src": [
   [
    "Kerr ZY, 2010",
    "https://doi.org/10.1177/0363546509351560"
   ],
   [
    "Jumbelic MI, 2007",
    "https://doi.org/10.1111/j.1556-4029.2007.00429.x"
   ],
   [
    "Sheridan A, 2019",
    "https://doi.org/10.1519/JSC.0000000000002285"
   ]
  ]
 },
 "e-young": {
  "why": "Children's doctors and exercise experts agree: strength training is fine for young people when it is taught and watched, and max tests belong with qualified people.",
  "sure": "strong",
  "by": "Stricker and others 2020; Behm and others 2008; Faigenbaum and others 2003",
  "more": 2,
  "src": [
   [
    "Stricker PR, 2020",
    "https://doi.org/10.1542/peds.2020-1011"
   ],
   [
    "Behm DG, 2008",
    "https://pubmed.ncbi.nlm.nih.gov/18461111/"
   ],
   [
    "Faigenbaum AD, 2003",
    "https://doi.org/10.1519/1533-4287(2003)017<0162:mstihc>2.0.co;2"
   ],
   [
    "Faigenbaum AD, 2012",
    "https://doi.org/10.1519/JSC.0b013e318220db2c"
   ]
  ]
 },
 "e-breath": {
  "why": "Blood pressure jumps during very heavy lifts, more so when the breath is held.",
  "sure": "moderate",
  "by": "Paluch and others 2024; Narloch and others 1995; MacDougall and others 1985",
  "more": 1,
  "src": [
   [
    "Paluch AE, 2024",
    "https://doi.org/10.1161/CIR.0000000000001189"
   ],
   [
    "Narloch JA, 1995",
    "https://doi.org/10.1016/s0003-9993(95)80578-8"
   ],
   [
    "MacDougall JD, 1985",
    "https://doi.org/10.1152/jappl.1985.58.3.785"
   ],
   [
    "Barnard KL, 1999",
    "https://doi.org/10.1097/00008483-199901000-00007"
   ]
  ]
 },
 "f-ratio": {
  "why": "Nobody has tested which mix of sets is best. The simple reason for it is that every muscle you want to train needs its own sets.",
  "sure": "none",
  "by": "Negrete and others 2013; Baker and others 2004; Merrigan and others 2022",
  "more": 1,
  "src": [
   [
    "Negrete RJ, 2013",
    "https://pubmed.ncbi.nlm.nih.gov/23593552/"
   ],
   [
    "Baker DG, 2004",
    "https://doi.org/10.1519/R-12382.1"
   ],
   [
    "Merrigan JJ, 2022",
    "https://doi.org/10.3233/WOR-210761"
   ],
   [
    "Merrigan JJ, 2020",
    "https://doi.org/10.70252/QORU9293"
   ]
  ],
  "n": {
   "minWorkouts": 8,
   "minSets": 20,
   "factor": 0.5,
   "days": 28,
   "quietDays": 90
  }
 },
 "f-injury": {
  "why": "Reviews of leg strength ratios found them of little use for predicting injuries. For push and pull sets there are no such studies.",
  "sure": "moderate",
  "by": "Kellis and others 2023; Green and others 2018; Bagordo and others 2020",
  "more": 3,
  "src": [
   [
    "Kellis E, 2023",
    "https://doi.org/10.1016/j.jshs.2022.01.002"
   ],
   [
    "Green B, 2018",
    "https://doi.org/10.1136/bjsports-2017-098101"
   ],
   [
    "Bagordo A, 2020",
    "https://doi.org/10.3390/sports8090124"
   ],
   [
    "Kwan CK, 2021",
    "https://doi.org/10.1177/20406223211026178"
   ]
  ]
 },
 "g-meaning": {
  "why": "Even sensors on the skin do not tell how much a muscle will grow, and soreness is a poor sign of what happened in it.",
  "sure": "weak",
  "by": "Vigotsky and others 2022; Vigotsky and others 2017; Nosaka and others 2002",
  "more": 1,
  "src": [
   [
    "Vigotsky AD, 2022",
    "https://doi.org/10.1007/s40279-021-01619-2"
   ],
   [
    "Vigotsky AD, 2017",
    "https://doi.org/10.3389/fphys.2017.00985"
   ],
   [
    "Nosaka K, 2002",
    "https://doi.org/10.1034/j.1600-0838.2002.10178.x"
   ],
   [
    "Bishop MD, 2011",
    "https://doi.org/10.1016/j.spinee.2011.11.005"
   ]
  ]
 },
 "g-table": {
  "why": "Measured with sensors on the skin, in small groups of 8 to 22 people or in reviews of such studies.",
  "sure": "moderate",
  "by": "Stastny and others 2017; Andersen and others 2008; Lehman and others 2004",
  "more": 9,
  "src": [
   [
    "Stastny P, 2017",
    "https://doi.org/10.1371/journal.pone.0171632"
   ],
   [
    "Andersen LL, 2008",
    "https://doi.org/10.2522/ptj.20070304"
   ],
   [
    "Lehman GJ, 2004",
    "https://doi.org/10.1186/1476-5918-3-4"
   ],
   [
    "Martín-Fuentes I, 2020",
    "https://doi.org/10.1371/journal.pone.0229507"
   ]
  ],
  "n": {
   "pairs": [
    {
     "exercise": "bench press, push-up",
     "felt": "back of the upper arm (triceps)",
     "answer": "normal",
     "why": "Works about as much as the chest in the bench press",
     "pmid": [
      "28170449"
     ]
    },
    {
     "exercise": "bench press, push-up",
     "felt": "front of the shoulder",
     "answer": "normal helper",
     "why": "Works too, but less than chest and triceps",
     "pmid": [
      "28170449"
     ]
    },
    {
     "exercise": "overhead press",
     "felt": "back of the upper arm, side and neck side of the shoulder",
     "answer": "normal",
     "why": "These muscles are measured at work in every version",
     "pmid": [
      "35936912"
     ]
    },
    {
     "exercise": "lateral raise, upright row",
     "felt": "neck side (upper trapezius)",
     "answer": "normal",
     "why": "Close to its maximum even with light weights: 97 % and 85 %",
     "pmid": [
      "18339796"
     ]
    },
    {
     "exercise": "front raise",
     "felt": "upper chest",
     "answer": "normal helper",
     "why": "More chest work than in the side raise",
     "pmid": [
      "32824894"
     ]
    },
    {
     "exercise": "pulldown, row",
     "felt": "front of the upper arm (biceps)",
     "answer": "normal",
     "why": "Worked the same in all four pulls tested. A cue raised the lats but did not lower the biceps",
     "pmid": [
      "15228624",
      "19826307"
     ]
    },
    {
     "exercise": "bent-over row",
     "felt": "lower back",
     "answer": "normal",
     "why": "It has to hold the body up: largest load of three rows",
     "pmid": [
      "19620925"
     ]
    },
    {
     "exercise": "deadlift",
     "felt": "lower back, front of the thighs",
     "answer": "normal",
     "why": "Both worked more than glutes and hamstrings",
     "pmid": [
      "32107499"
     ]
    },
    {
     "exercise": "Romanian deadlift",
     "felt": "lower back",
     "answer": "normal helper",
     "why": "Works, but less than the hamstrings in most studies",
     "pmid": [
      "32107499",
      "35162922"
     ]
    },
    {
     "exercise": "squat",
     "felt": "lower back",
     "answer": "normal helper",
     "why": "Works more the deeper the squat",
     "pmid": [
      "42512881"
     ]
    },
    {
     "exercise": "leg press",
     "felt": "glutes or hamstrings instead of front thigh",
     "answer": "normal helper",
     "why": "A wide, high foot place gives more hamstring work than a narrow, high one",
     "pmid": [
      "11528346"
     ]
    },
    {
     "exercise": "hip thrust",
     "felt": "lower back, hamstrings",
     "answer": "normal helper",
     "why": "Order of activity: glutes, lower back, hamstrings, front thigh",
     "pmid": [
      "31191088"
     ]
    },
    {
     "exercise": "sit-up, leg raise",
     "felt": "front of the hip",
     "answer": "normal",
     "why": "Hip bending muscles work clearly in both",
     "pmid": [
      "27065536"
     ]
    },
    {
     "exercise": "biceps curl",
     "felt": "forearm, front of the shoulder",
     "answer": "normal helper",
     "why": "Forearm works in all grips; the shoulder a little more with palms down or facing in",
     "pmid": [
      "36976950"
     ]
    }
   ]
  }
 },
 "g-focus": {
  "why": "Small studies show people can make a muscle work a bit more with light and medium weights. Heavy weights leave little room for it.",
  "sure": "moderate",
  "by": "Calatayud and others 2016; Calatayud and others 2017; Snyder and others 2009",
  "more": 3,
  "src": [
   [
    "Calatayud J, 2016",
    "https://doi.org/10.1007/s00421-015-3305-7"
   ],
   [
    "Calatayud J, 2017",
    "https://doi.org/10.1007/s00421-017-3637-6"
   ],
   [
    "Snyder BJ, 2009",
    "https://doi.org/10.1519/JSC.0b013e3181bb7213"
   ],
   [
    "Schoenfeld BJ, 2018",
    "https://doi.org/10.1080/17461391.2018.1447020"
   ]
  ]
 },
 "h-good": {
  "why": "Studies compare muscle growth best by the number of hard sets.",
  "sure": "moderate",
  "by": "Baz-Valle and others 2021; Nunes and others 2021",
  "more": 0,
  "src": [
   [
    "Baz-Valle E, 2021",
    "https://doi.org/10.1519/JSC.0000000000002776"
   ],
   [
    "Nunes JP, 2021",
    "https://doi.org/10.1007/s40279-021-01449-2"
   ]
  ]
 },
 "h-mislead": {
  "why": "Total kg mixes weight, reps and machine type, so it cannot tell you if you got stronger.",
  "sure": "moderate",
  "by": "Nunes and others 2021; Nuzzo and others 2024; Halperin and others 2022",
  "more": 0,
  "src": [
   [
    "Nunes JP, 2021",
    "https://doi.org/10.1007/s40279-021-01449-2"
   ],
   [
    "Nuzzo JL, 2024",
    "https://doi.org/10.1007/s40279-023-01937-7"
   ],
   [
    "Halperin I, 2022",
    "https://doi.org/10.1007/s40279-021-01559-x"
   ]
  ]
 },
 "h-trend": {
  "why": "The 6 and 3 are our own careful choice, so that normal ups and downs do not look like a trend.",
  "sure": "weak",
  "by": "Grgic and others 2020; Knaier and others 2022",
  "more": 0,
  "src": [
   [
    "Grgic J, 2020",
    "https://doi.org/10.1186/s40798-020-00260-z"
   ],
   [
    "Knaier R, 2022",
    "https://doi.org/10.1249/MSS.0000000000002773"
   ]
  ]
 },
 "tape": {
  "why": "Measured twice by the same hand, a waist can differ by 1 to 6 cm. An arm or a calf differs less. The limits of this app are chosen with that in mind.",
  "sure": "moderate",
  "thumb": 1,
  "by": "Verweij and others 2013",
  "more": 0,
  "src": [["Verweij and others, 2013", "https://doi.org/10.1017/S1368980012002741"]]
 }
};
export const LEVELS = [['new', 'Just starting'], ['early', 'Under 6 months'], ['middle', '6 months to 2 years'], ['long', 'Over 2 years']];
export const num = id => { const e = EVIDENCE[id]; if (!e?.n) throw Error('no numbers for ' + id); return e.n; };
// the value for how long somebody has been lifting. Not told = the careful "unknown" one
export const by = (table, level) => table[level] ?? table.unknown ?? table.middle;
export const why = id => { const e = EVIDENCE[id]; return e ? { text: e.why + (/rule of thumb/i.test(e.why) ? '' : e.thumb ? ' The exact number is a rule of thumb.' : e.sure === 'weak' ? ' This is not very sure.' : ''), by: e.by + (e.more ? ` and ${e.more} more` : '') } : null; };
