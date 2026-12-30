'use strict';
// สร้างอัตโนมัติจาก spec/data/*.json ห้ามแก้มือ: node tools/build-data.mjs
window.Ryokan = window.Ryokan || {};
Ryokan.data = {
 "economy": {
  "schemaVersion": 1,
  "notes": "ตัวเลขเริ่มต้นเพื่อทดสอบ ต้องจูนทีหลัง; เงินเป็นเยนในเกม; โอกาสและอัตราเป็นทศนิยม 0–1; เวลาที่ลงท้าย Minutes/Hour เป็นเวลาในเกม",
  "time": {
   "dayRealSeconds": 360,
   "realSecondsPerGameHour": 15,
   "speeds": [
    0,
    1,
    2
   ],
   "daysPerSeason": 7,
   "startDay": 1,
   "startHour": 8,
   "startSeason": "spring",
   "offlineProgress": false,
   "walkPxPerRealSecond": 160,
   "hours": {
    "staffDay": [
     6,
     22
    ],
    "onsen": [
     6,
     22
    ],
    "breakfast": [
     6.5,
     9
    ],
    "lunch": [
     11,
     14
    ],
    "dinner": [
     17,
     21
    ],
    "leisure": [
     9,
     21
    ],
    "checkOut": [
     8,
     10
    ],
    "dayArrival": [
     9,
     16
    ],
    "overnightArrival": [
     14,
     19
    ],
    "dayVisitorLeaveBy": 18,
    "guestSleep": [
     22,
     6.5
    ],
    "ledgerClose": 24
   }
  },
  "seasons": [
   {
    "id": "spring",
    "nameTh": "ใบไม้ผลิ",
    "demandMultiplier": 1.1,
    "roomPriceMultiplier": 1.05,
    "onsenTicketMultiplier": 1,
    "upkeepMultiplier": 1,
    "activityMultiplier": {
     "courtyard": 1.4,
     "yukata-rental": 1.1
    }
   },
   {
    "id": "summer",
    "nameTh": "ร้อน",
    "demandMultiplier": 0.95,
    "roomPriceMultiplier": 1,
    "onsenTicketMultiplier": 0.85,
    "upkeepMultiplier": 1,
    "activityMultiplier": {
     "yukata-rental": 1.5,
     "tea-room": 1.1
    }
   },
   {
    "id": "autumn",
    "nameTh": "ใบไม้ร่วง",
    "demandMultiplier": 1.2,
    "roomPriceMultiplier": 1.1,
    "onsenTicketMultiplier": 1.05,
    "upkeepMultiplier": 1,
    "activityMultiplier": {
     "courtyard": 1.5,
     "souvenir-shop": 1.15
    }
   },
   {
    "id": "winter",
    "nameTh": "หนาว",
    "demandMultiplier": 1.05,
    "roomPriceMultiplier": 1.05,
    "onsenTicketMultiplier": 1.25,
    "upkeepMultiplier": 1.15,
    "activityMultiplier": {
     "courtyard": 0.6,
     "massage": 1.2,
     "tea-room": 1.2
    }
   }
  ],
  "favoriteSeasonSpawnMultiplier": 2,
  "money": {
   "startingCash": 20000,
   "openingSupport": {
    "days": 1,
    "shareOfWagesAndUpkeep": 0.6,
    "labelTh": "เงินสนับสนุนวันเปิดร้าน"
   },
   "safetyLoan": {
    "triggerCashBelow": 0,
    "amount": 10000,
    "maxOutstanding": 20000,
    "interestRate": 0,
    "repayShareOfDailyProfit": 0.2
   },
   "negativeCashBlocks": [
    "build",
    "hire",
    "emergencyOrder"
   ]
  },
  "pricing": {
   "playerMultiplier": {
    "min": 0.8,
    "max": 1.3,
    "step": 0.05,
    "default": 1
   },
   "categories": [
    "room",
    "onsen",
    "food",
    "souvenir",
    "service"
   ],
   "demandElasticity": 1.5,
   "itemOverrideCategories": [
    "food",
    "souvenir"
   ],
   "earlyLeaveRoomRefundRate": 0.5
  },
  "demand": {
   "overnightBase": 2.5,
   "overnightPerReputation": 0.22,
   "dayVisitorBase": 4,
   "dayVisitorPerReputation": 0.16,
   "varietyBonusPerOptionalRoomType": 0.03,
   "optionalRoomTypes": [
    "souvenir-shop",
    "tea-room",
    "yukata-rental",
    "courtyard",
    "massage"
   ],
   "dailyRandomRange": [
    0.85,
    1.15
   ],
   "openingRamp": {
    "startMultiplier": 0.65,
    "fullDay": 8
   }
  },
  "segments": [
   {
    "id": "day-visitor",
    "nameTh": "แขกไปกลับ",
    "stay": "day",
    "minReputation": 0,
    "weight": 100,
    "nightsChance": {},
    "partySizeChance": {
     "1": 0.5,
     "2": 0.35,
     "3": 0.15
    },
    "priceSensitivity": 1.2,
    "patienceMultiplier": 1,
    "expectationOffset": 0,
    "onsenVisits": 1,
    "meals": {
     "lunch": 0.5
    },
    "activityChance": {
     "souvenir-shop": 0.35,
     "tea-room": 0.25,
     "yukata-rental": 0.15,
     "courtyard": 0.4,
     "massage": 0.1
    },
    "souvenirItems": 1
   },
   {
    "id": "traveller",
    "nameTh": "นักเดินทาง",
    "stay": "overnight",
    "minReputation": 0,
    "weight": 50,
    "nightsChance": {
     "1": 0.9,
     "2": 0.1
    },
    "partySizeChance": {
     "1": 0.5,
     "2": 0.35,
     "3": 0.15
    },
    "priceSensitivity": 1,
    "patienceMultiplier": 1,
    "expectationOffset": 0,
    "onsenVisits": 2,
    "meals": {
     "dinner": 0.8,
     "breakfast": 0.85
    },
    "activityChance": {
     "souvenir-shop": 0.5,
     "tea-room": 0.3,
     "yukata-rental": 0.3,
     "courtyard": 0.5,
     "massage": 0.15
    },
    "souvenirItems": 1.2
   },
   {
    "id": "foodie",
    "nameTh": "สายกิน",
    "stay": "overnight",
    "minReputation": 10,
    "weight": 25,
    "nightsChance": {
     "1": 1
    },
    "partySizeChance": {
     "1": 0.3,
     "2": 0.5,
     "3": 0.2
    },
    "priceSensitivity": 0.8,
    "patienceMultiplier": 1.1,
    "expectationOffset": -2,
    "onsenVisits": 1,
    "meals": {
     "dinner": 1,
     "breakfast": 1
    },
    "activityChance": {
     "souvenir-shop": 0.5,
     "tea-room": 0.6,
     "yukata-rental": 0.2,
     "courtyard": 0.4,
     "massage": 0.1
    },
    "souvenirItems": 1.3
   },
   {
    "id": "relaxer",
    "nameTh": "สายพักผ่อน",
    "stay": "overnight",
    "minReputation": 20,
    "weight": 25,
    "nightsChance": {
     "1": 0.6,
     "2": 0.4
    },
    "partySizeChance": {
     "1": 0.4,
     "2": 0.5,
     "3": 0.1
    },
    "priceSensitivity": 0.8,
    "patienceMultiplier": 0.85,
    "expectationOffset": -2,
    "onsenVisits": 3,
    "meals": {
     "dinner": 0.8,
     "breakfast": 0.8
    },
    "activityChance": {
     "souvenir-shop": 0.35,
     "tea-room": 0.5,
     "yukata-rental": 0.4,
     "courtyard": 0.7,
     "massage": 0.6
    },
    "souvenirItems": 1.1
   },
   {
    "id": "vip",
    "nameTh": "แขกพิเศษ",
    "stay": "overnight",
    "minReputation": 50,
    "weight": 12,
    "nightsChance": {
     "1": 0.7,
     "2": 0.3
    },
    "partySizeChance": {
     "1": 0.4,
     "2": 0.6
    },
    "priceSensitivity": 0.4,
    "patienceMultiplier": 1.35,
    "expectationOffset": -6,
    "onsenVisits": 2,
    "meals": {
     "dinner": 1,
     "breakfast": 1
    },
    "activityChance": {
     "souvenir-shop": 0.8,
     "tea-room": 0.8,
     "yukata-rental": 0.6,
     "courtyard": 0.8,
     "massage": 0.7
    },
    "souvenirItems": 2.5
   }
  ],
  "satisfaction": {
   "factorLabelsTh": {
    "room": "ห้องพัก",
    "onsen": "ออนเซ็น",
    "food": "อาหาร",
    "cleanliness": "ความสะอาด",
    "service": "บริการ",
    "facilities": "บรรยากาศและกิจกรรม",
    "value": "ความคุ้มราคา"
   },
   "weights": {
    "overnight": {
     "room": 0.24,
     "onsen": 0.2,
     "food": 0.18,
     "cleanliness": 0.12,
     "service": 0.11,
     "facilities": 0.08,
     "value": 0.07
    },
    "day": {
     "room": 0,
     "onsen": 0.38,
     "food": 0.18,
     "cleanliness": 0.15,
     "service": 0.14,
     "facilities": 0.08,
     "value": 0.07
    }
   },
   "facilityBlend": {
    "roomQuality": 0.6,
    "staffQuality": 0.4
   },
   "crowdedAbove": 0.8,
   "crowdedPenalty": 10,
   "missingNeedScore": 20,
   "facilitiesBase": 40,
   "extraSameTypeAmbienceRate": 0.25,
   "facilitiesBlend": {
    "ambience": 0.6,
    "activities": 0.4
   },
   "valueBase": 75,
   "valuePerPriceStep": 100,
   "serviceBlend": {
    "staffQuality": 0.5,
    "promptness": 0.5
   },
   "promptnessLossPerWaitMinute": 2,
   "primaryLikeBonus": 8,
   "secondaryLikeBonus": 4,
   "patiencePenaltyRate": 0.25
  },
  "patience": {
   "start": 100,
   "irritatedBelow": 40,
   "leaveAt": 0,
   "recoverPerActivity": 5,
   "recoverFromMassage": 20,
   "waiting": {
    "checkIn": {
     "graceMinutes": 15,
     "lossPerMinute": 1
    },
    "roomNotReady": {
     "graceMinutes": 15,
     "lossPerMinute": 0.8
    },
    "onsen": {
     "graceMinutes": 10,
     "lossPerMinute": 0.7
    },
    "food": {
     "graceMinutes": 25,
     "lossPerMinute": 0.8
    },
    "checkout": {
     "graceMinutes": 10,
     "lossPerMinute": 0.8
    },
    "activity": {
     "graceMinutes": 10,
     "lossPerMinute": 0.4
    }
   },
   "maxQueueMinutes": {
    "onsen": 45,
    "food": 60,
    "activity": 25
   },
   "events": {
    "needUnavailable": -15,
    "dirtyFacility": -10,
    "menuSoldOut": -8,
    "noisyNight": -10,
    "overcrowded": -5
   }
  },
  "reviews": {
   "chance": 0.6,
   "earlyLeaveAlwaysReviews": true,
   "starMinSatisfaction": {
    "1": 0,
    "2": 40,
    "3": 55,
    "4": 70,
    "5": 85
   },
   "reputationDelta": {
    "1": -0.6,
    "2": -0.3,
    "3": 0,
    "4": 0.15,
    "5": 0.3
   },
   "maxDailyLoss": 4
  },
  "reputation": {
   "start": 10,
   "min": 0,
   "max": 100,
   "gainDiminishes": true,
   "tiers": [
    {
     "min": 0,
     "nameTh": "เรียวกังริมทาง",
     "expectationOffset": 0
    },
    {
     "min": 20,
     "nameTh": "ที่พักน่ารู้จัก",
     "expectationOffset": -2
    },
    {
     "min": 40,
     "nameTh": "เรียวกังยอดนิยม",
     "expectationOffset": -5
    },
    {
     "min": 60,
     "nameTh": "เรียวกังมีชื่อ",
     "expectationOffset": -8
    },
    {
     "min": 80,
     "nameTh": "เรียวกังในตำนาน",
     "expectationOffset": -11
    }
   ]
  },
  "staff": {
   "starter": [
    "calico-cat",
    "rabbit",
    "otter",
    "panda",
    "fox"
   ],
   "hireFeeDays": 3,
   "candidatePoolSize": 3,
   "candidateRefreshHour": 6,
   "maxStaff": 40,
   "severanceDays": 0,
   "tempHelper": {
    "wagePerDay": 900,
    "skillLevel": 2
   },
   "fatigue": {
    "max": 100,
    "breakAt": 70,
    "resumeAt": 30,
    "breakRecoveryPerHour": 20,
    "forcedRestAt": 90,
    "efficiencyBands": [
     {
      "below": 50,
      "speed": 1,
      "qualityOffset": 0
     },
     {
      "below": 70,
      "speed": 0.9,
      "qualityOffset": -3
     },
     {
      "below": 90,
      "speed": 0.75,
      "qualityOffset": -8
     },
     {
      "below": 101,
      "speed": 0,
      "qualityOffset": 0
     }
    ]
   },
   "mood": {
    "start": 75,
    "min": 0,
    "max": 100,
    "qualityOffsetLow": -8,
    "lowBelow": 30,
    "qualityOffsetHigh": 4,
    "highFrom": 80,
    "dailyWellRested": 3,
    "dailyOverworked": -6,
    "overworkedFatigue": 80,
    "leaveApproved": 15,
    "leaveRefused": -15,
    "unpaidWage": -20
   },
   "leave": {
    "requestAfterWorkDays": 6,
    "maxShareOffPerDay": 0.2,
    "paidShareOfWage": 0.5,
    "recoveryPerHour": 15,
    "moodBreakBelow": 15,
    "moodBreakDays": 2
   }
  },
  "ingredients": [
   {
    "id": "rice",
    "nameTh": "ข้าว",
    "unitCost": 20,
    "shelfLifeDays": 14,
    "seasonal": false
   },
   {
    "id": "noodles",
    "nameTh": "เส้นอุด้ง",
    "unitCost": 30,
    "shelfLifeDays": 5,
    "seasonal": false
   },
   {
    "id": "vegetables",
    "nameTh": "ผัก",
    "unitCost": 25,
    "shelfLifeDays": 3,
    "seasonal": false
   },
   {
    "id": "fish",
    "nameTh": "ปลา",
    "unitCost": 70,
    "shelfLifeDays": 2,
    "seasonal": false
   },
   {
    "id": "tofu",
    "nameTh": "เต้าหู้",
    "unitCost": 30,
    "shelfLifeDays": 3,
    "seasonal": false
   },
   {
    "id": "seaweed",
    "nameTh": "สาหร่ายและดาชิ",
    "unitCost": 20,
    "shelfLifeDays": 20,
    "seasonal": false
   },
   {
    "id": "fruit",
    "nameTh": "ผลไม้",
    "unitCost": 35,
    "shelfLifeDays": 4,
    "seasonal": false
   },
   {
    "id": "red-bean",
    "nameTh": "ถั่วแดง",
    "unitCost": 25,
    "shelfLifeDays": 14,
    "seasonal": false
   },
   {
    "id": "tea-leaf",
    "nameTh": "ใบชา",
    "unitCost": 25,
    "shelfLifeDays": 28,
    "seasonal": false
   },
   {
    "id": "herb",
    "nameTh": "สมุนไพร",
    "unitCost": 30,
    "shelfLifeDays": 7,
    "seasonal": false
   },
   {
    "id": "seasonal-pick",
    "nameTh": "วัตถุดิบตามฤดู",
    "unitCost": 65,
    "shelfLifeDays": 2,
    "seasonal": true
   }
  ],
  "menu": [
   {
    "id": "morning-set",
    "nameTh": "ชุดเช้าข้าวและซุปเต้าหู้",
    "madeAt": "kitchen",
    "meals": [
     "breakfast"
    ],
    "price": 320,
    "ingredients": {
     "rice": 1,
     "tofu": 1,
     "seaweed": 1
    },
    "cookMinutes": 12,
    "baseQuality": 62,
    "tags": [],
    "seasons": [],
    "unlockReputation": 0
   },
   {
    "id": "grilled-fish-breakfast",
    "nameTh": "ชุดเช้าปลาย่าง",
    "madeAt": "kitchen",
    "meals": [
     "breakfast"
    ],
    "price": 450,
    "ingredients": {
     "rice": 1,
     "fish": 1,
     "seaweed": 1
    },
    "cookMinutes": 18,
    "baseQuality": 72,
    "tags": [],
    "seasons": [],
    "unlockReputation": 15
   },
   {
    "id": "udon",
    "nameTh": "อุด้งร้อน",
    "madeAt": "kitchen",
    "meals": [
     "lunch",
     "dinner"
    ],
    "price": 420,
    "ingredients": {
     "noodles": 1,
     "vegetables": 1,
     "seaweed": 1
    },
    "cookMinutes": 14,
    "baseQuality": 62,
    "tags": [],
    "seasons": [],
    "unlockReputation": 0
   },
   {
    "id": "tofu-hotpot",
    "nameTh": "หม้อไฟเต้าหู้",
    "madeAt": "kitchen",
    "meals": [
     "lunch",
     "dinner"
    ],
    "price": 560,
    "ingredients": {
     "tofu": 2,
     "vegetables": 2,
     "seaweed": 1
    },
    "cookMinutes": 22,
    "baseQuality": 70,
    "tags": [],
    "seasons": [],
    "unlockReputation": 0
   },
   {
    "id": "fish-set",
    "nameTh": "ชุดปลาย่าง",
    "madeAt": "kitchen",
    "meals": [
     "lunch",
     "dinner"
    ],
    "price": 680,
    "ingredients": {
     "rice": 1,
     "fish": 2,
     "vegetables": 1
    },
    "cookMinutes": 24,
    "baseQuality": 76,
    "tags": [],
    "seasons": [],
    "unlockReputation": 0
   },
   {
    "id": "kaiseki",
    "nameTh": "สำรับไคเซกิ",
    "madeAt": "kitchen",
    "meals": [
     "dinner"
    ],
    "price": 1400,
    "ingredients": {
     "rice": 1,
     "fish": 2,
     "vegetables": 2,
     "tofu": 1,
     "seasonal-pick": 2
    },
    "cookMinutes": 40,
    "baseQuality": 90,
    "tags": [
     "seasonalMeal"
    ],
    "seasons": [],
    "unlockReputation": 40
   },
   {
    "id": "spring-bamboo-rice",
    "nameTh": "ชุดข้าวหน่อไม้",
    "madeAt": "kitchen",
    "meals": [
     "lunch",
     "dinner"
    ],
    "price": 720,
    "ingredients": {
     "rice": 1,
     "vegetables": 1,
     "seasonal-pick": 2
    },
    "cookMinutes": 22,
    "baseQuality": 80,
    "tags": [
     "seasonalMeal"
    ],
    "seasons": [
     "spring"
    ],
    "unlockReputation": 0
   },
   {
    "id": "summer-cold-noodles",
    "nameTh": "ชุดเส้นเย็นฤดูร้อน",
    "madeAt": "kitchen",
    "meals": [
     "lunch",
     "dinner"
    ],
    "price": 680,
    "ingredients": {
     "noodles": 1,
     "vegetables": 1,
     "seasonal-pick": 2
    },
    "cookMinutes": 16,
    "baseQuality": 79,
    "tags": [
     "seasonalMeal"
    ],
    "seasons": [
     "summer"
    ],
    "unlockReputation": 0
   },
   {
    "id": "autumn-mushroom-rice",
    "nameTh": "ชุดข้าวเห็ดฤดูใบไม้ร่วง",
    "madeAt": "kitchen",
    "meals": [
     "lunch",
     "dinner"
    ],
    "price": 740,
    "ingredients": {
     "rice": 1,
     "vegetables": 1,
     "seasonal-pick": 2
    },
    "cookMinutes": 22,
    "baseQuality": 82,
    "tags": [
     "seasonalMeal"
    ],
    "seasons": [
     "autumn"
    ],
    "unlockReputation": 0
   },
   {
    "id": "winter-stew",
    "nameTh": "หม้อตุ๋นฤดูหนาว",
    "madeAt": "kitchen",
    "meals": [
     "lunch",
     "dinner"
    ],
    "price": 760,
    "ingredients": {
     "tofu": 1,
     "vegetables": 2,
     "seasonal-pick": 2
    },
    "cookMinutes": 28,
    "baseQuality": 82,
    "tags": [
     "seasonalMeal"
    ],
    "seasons": [
     "winter"
    ],
    "unlockReputation": 0
   },
   {
    "id": "green-tea",
    "nameTh": "ชาเขียวร้อน",
    "madeAt": "tea-room",
    "meals": [
     "tea"
    ],
    "price": 180,
    "ingredients": {
     "tea-leaf": 1
    },
    "cookMinutes": 6,
    "baseQuality": 70,
    "tags": [
     "hotTea"
    ],
    "seasons": [],
    "unlockReputation": 0
   },
   {
    "id": "herbal-tea",
    "nameTh": "ชาสมุนไพร",
    "madeAt": "tea-room",
    "meals": [
     "tea"
    ],
    "price": 220,
    "ingredients": {
     "herb": 1
    },
    "cookMinutes": 6,
    "baseQuality": 72,
    "tags": [
     "hotTea",
     "herbalTea"
    ],
    "seasons": [],
    "unlockReputation": 0
   },
   {
    "id": "wagashi-tea-set",
    "nameTh": "ชุดชากับขนมตามฤดู",
    "madeAt": "tea-room",
    "meals": [
     "tea"
    ],
    "price": 420,
    "ingredients": {
     "tea-leaf": 1,
     "red-bean": 1,
     "seasonal-pick": 1
    },
    "cookMinutes": 10,
    "baseQuality": 82,
    "tags": [
     "hotTea",
     "seasonalSweet"
    ],
    "seasons": [],
    "unlockReputation": 0
   }
  ],
  "food": {
   "qualityBlend": {
    "base": 0.5,
    "cook": 0.3,
    "freshness": 0.2
   },
   "restaurantBlend": {
    "dish": 0.7,
    "restaurant": 0.3
   },
   "seasonalDishBonus": 5,
   "freshnessAtHalfLife": 80,
   "freshnessAtLastDay": 55,
   "favoriteTagChoiceMultiplier": 2.5,
   "orderArrivesHour": 6,
   "autoOrderBuffer": 0.1,
   "emergencyPriceMultiplier": 1.5,
   "cookingWasteRate": 0.04,
   "leftoverWasteRate": 0.03,
   "disposalCostPerUnit": 4,
   "maxActiveMenu": 8,
   "souvenirWasteShare": 0.2
  },
  "souvenirs": [
   {
    "id": "keychain",
    "nameTh": "พวงกุญแจสัตว์",
    "price": 250,
    "cost": 90,
    "appeal": 10,
    "tags": [],
    "seasons": [],
    "unlockReputation": 5
   },
   {
    "id": "hand-towel",
    "nameTh": "ผ้าเช็ดมือเทะนุงุอิ",
    "price": 380,
    "cost": 150,
    "appeal": 9,
    "tags": [],
    "seasons": [],
    "unlockReputation": 5
   },
   {
    "id": "seasonal-sweets",
    "nameTh": "กล่องขนมตามฤดู",
    "price": 480,
    "cost": 210,
    "appeal": 9,
    "tags": [
     "seasonalSweet"
    ],
    "seasons": [],
    "unlockReputation": 5
   },
   {
    "id": "tea-cup",
    "nameTh": "ถ้วยชาเครื่องปั้น",
    "price": 750,
    "cost": 320,
    "appeal": 6,
    "tags": [
     "pottery"
    ],
    "seasons": [],
    "unlockReputation": 10
   },
   {
    "id": "furoshiki",
    "nameTh": "ผ้าห่อของฟุโรชิกิ",
    "price": 620,
    "cost": 260,
    "appeal": 6,
    "tags": [],
    "seasons": [],
    "unlockReputation": 20
   },
   {
    "id": "vase",
    "nameTh": "แจกันเครื่องปั้นใบเล็ก",
    "price": 1300,
    "cost": 560,
    "appeal": 3,
    "tags": [
     "pottery"
    ],
    "seasons": [],
    "unlockReputation": 40
   }
  ],
  "save": {
   "storageKey": "ryokan-animals.save.v1",
   "backupKey": "ryokan-animals.save.v1.bak",
   "autosaveRealSeconds": 30
  }
 },
 "rooms": {
  "schemaVersion": 1,
  "notes": "ตัวเลขเริ่มต้นเพื่อทดสอบ ต้องจูนทีหลัง; 1 บล็อก = 192×224 px; ห้องซื้อทีละ 1 ช่องห้อง (slot) = grid.blocksPerSlot บล็อก; อาร์เรย์สามค่าและ size 1/2/3 = ห้องกว้าง 2/4/6 บล็อก; slotCost = ราคาของช่องห้องที่ทำให้กลุ่มกว้าง 2/4/6 บล็อก (ไม่ใช่ราคารวม); บันได 1 ชิ้นกว้าง stairs.widthBlocks บล็อก; grid.columns และ starterLayout.column (ขอบซ้าย) มีหน่วยเป็นบล็อก; grid.maxFloors = null คือไม่จำกัดจำนวนชั้น; imageSet = placeholder คือยังไม่มีภาพ ให้โค้ดวาดกรอบสีและชื่อห้องตาม placeholder ห้ามโหลดไฟล์ เมื่อภาพผ่านอนุมัติให้เปลี่ยน imageSet เป็นชื่อโฟลเดอร์ใน design/",
  "imageSet": "expansion-v18",
  "imagePath": "design/{set}/rooms/{id}-{blocks}b.png",
  "placeholder": {
   "fill": "#EADFC8",
   "border": "#8A6A4F",
   "textColor": "#493428",
   "text": "{nameTh}"
  },
  "grid": {
   "subgridPx": 32,
   "blockWidthPx": 192,
   "blockHeightPx": 224,
   "blocksPerSlot": 2,
   "maxGroupSize": 3,
   "columns": 28,
   "maxFloors": null
  },
  "construction": {
   "refundRate": 0.5,
   "moveFeeRate": 0.1
  },
  "stairs": {
   "nameTh": "บันได",
   "widthBlocks": 1,
   "widthPx": 192,
   "heightPx": 224,
   "imageSet": "expansion-v18",
   "imagePath": "design/{set}/stairs/straight.png",
   "slotCost": 1500,
   "upkeepPerDay": 15,
   "unlockReputation": 0,
   "climbRealSeconds": 2.5
  },
  "condition": {
   "start": 100,
   "decayPerDay": 3,
   "decayPerUse": 0.15,
   "effectivenessAtZero": 0.6,
   "repairBelow": 75,
   "closeBelow": 20,
   "outsourceCostPerPointPerSlot": 8,
   "workshopCostPerPointPerSlot": 3
  },
  "cleanliness": {
   "start": 100,
   "dropPerUse": 1.5,
   "staffRestorePerHour": 12,
   "selfRestorePerHour": 4,
   "dirtyBelow": 50,
   "guestRoomAfterCleaning": 95,
   "guestRoomDropPerNight": 40
  },
  "supportRoleEffects": {
   "luggage": {
    "checkInMinutes": -0.25
   },
   "roomDelivery": {
    "serviceScore": 5
   },
   "ingredientPrep": {
    "cookMinutes": -0.2
   },
   "towelCare": {
    "onsenCleaningRate": 0.3
   },
   "stockWrapping": {
    "sales": 0.1
   },
   "laundryFolding": {
    "housekeepingMinutes": -0.2
   }
  },
  "starterLayout": [
   {
    "room": "reception",
    "floor": 1,
    "column": 0
   },
   {
    "room": "restaurant",
    "floor": 1,
    "column": 2
   },
   {
    "room": "kitchen",
    "floor": 1,
    "column": 4
   },
   {
    "room": "stairs",
    "floor": 1,
    "column": 6
   },
   {
    "room": "laundry",
    "floor": 1,
    "column": 7
   },
   {
    "room": "onsen",
    "floor": 1,
    "column": 9
   },
   {
    "room": "guest-room",
    "floor": 2,
    "column": 0
   },
   {
    "room": "guest-room",
    "floor": 2,
    "column": 2
   },
   {
    "room": "guest-room",
    "floor": 2,
    "column": 4
   },
   {
    "room": "stairs",
    "floor": 2,
    "column": 6
   }
  ],
  "rooms": [
   {
    "id": "guest-room",
    "nameTh": "ห้องพัก",
    "functionTh": "แขกค้างคืน นอนและพักผ่อน",
    "unlockReputation": 0,
    "slotCost": [
     7500,
     8500,
     9000
    ],
    "upkeepPerDay": [
     120,
     225,
     325
    ],
    "capacity": [
     1,
     2,
     3
    ],
    "capacityUnitTh": "ฟูก",
    "useMinutes": 0,
    "staff": {
     "min": [
      0,
      0,
      0
     ],
     "recommended": [
      0,
      0,
      0
     ],
     "roles": []
    },
    "quality": [
     60,
     72,
     84
    ],
    "ambience": [
     0,
     0,
     3
    ],
    "satisfactionFactor": "room",
    "chargePerGuest": [
     900,
     980,
     1060
    ],
    "noisy": false,
    "cleaningMinutesPerFuton": 40
   },
   {
    "id": "onsen",
    "nameTh": "ออนเซ็น",
    "functionTh": "แช่น้ำร้อน แขกค้างคืนใช้ฟรี แขกไปกลับซื้อตั๋ว",
    "unlockReputation": 0,
    "slotCost": [
     13500,
     15000,
     18000
    ],
    "upkeepPerDay": [
     300,
     555,
     795
    ],
    "capacity": [
     3,
     7,
     12
    ],
    "capacityUnitTh": "แขกพร้อมกัน",
    "useMinutes": 45,
    "staff": {
     "min": [
      1,
      1,
      1
     ],
     "recommended": [
      1,
      2,
      2
     ],
     "roles": [
      "onsenCare",
      "towelCare"
     ]
    },
    "quality": [
     62,
     75,
     88
    ],
    "ambience": [
     0,
     4,
     8
    ],
    "satisfactionFactor": "onsen",
    "chargePerGuest": [
     250,
     310,
     370
    ],
    "noisy": false
   },
   {
    "id": "restaurant",
    "nameTh": "ร้านอาหาร",
    "functionTh": "นั่งกินอาหารจากครัว",
    "unlockReputation": 0,
    "slotCost": [
     9000,
     10000,
     11500
    ],
    "upkeepPerDay": [
     150,
     285,
     405
    ],
    "capacity": [
     2,
     4,
     6
    ],
    "capacityUnitTh": "ที่นั่ง",
    "useMinutes": 40,
    "staff": {
     "min": [
      1,
      1,
      1
     ],
     "recommended": [
      1,
      1,
      2
     ],
     "roles": [
      "serving"
     ]
    },
    "quality": [
     60,
     70,
     82
    ],
    "ambience": [
     0,
     2,
     4
    ],
    "satisfactionFactor": "food",
    "chargePerGuest": [
     0,
     0,
     0
    ],
    "noisy": true
   },
   {
    "id": "kitchen",
    "nameTh": "ครัว",
    "functionTh": "ปรุงอาหารและเก็บวัตถุดิบ",
    "unlockReputation": 0,
    "slotCost": [
     10000,
     10500,
     12000
    ],
    "upkeepPerDay": [
     195,
     360,
     510
    ],
    "capacity": [
     2,
     5,
     8
    ],
    "capacityUnitTh": "จานที่ปรุงพร้อมกัน",
    "useMinutes": 0,
    "staff": {
     "min": [
      1,
      1,
      1
     ],
     "recommended": [
      1,
      2,
      3
     ],
     "roles": [
      "cooking",
      "ingredientPrep"
     ]
    },
    "quality": [
     60,
     68,
     76
    ],
    "ambience": [
     0,
     0,
     0
    ],
    "satisfactionFactor": "food",
    "chargePerGuest": [
     0,
     0,
     0
    ],
    "noisy": true,
    "storageUnits": [
     80,
     180,
     300
    ]
   },
   {
    "id": "souvenir-shop",
    "nameTh": "ร้านของฝาก",
    "functionTh": "ขายของที่ระลึก",
    "unlockReputation": 12,
    "slotCost": [
     7500,
     8500,
     10000
    ],
    "upkeepPerDay": [
     105,
     195,
     280
    ],
    "capacity": [
     3,
     6,
     10
    ],
    "capacityUnitTh": "แขกพร้อมกัน",
    "useMinutes": 20,
    "staff": {
     "min": [
      1,
      1,
      1
     ],
     "recommended": [
      1,
      1,
      2
     ],
     "roles": [
      "souvenirAdvice",
      "stockWrapping"
     ]
    },
    "quality": [
     58,
     70,
     82
    ],
    "ambience": [
     2,
     4,
     6
    ],
    "satisfactionFactor": "facilities",
    "chargePerGuest": [
     0,
     0,
     0
    ],
    "noisy": false,
    "displayItems": [
     3,
     5,
     6
    ]
   },
   {
    "id": "reception",
    "nameTh": "โถงต้อนรับ",
    "functionTh": "เช็กอิน ฝากกระเป๋า ชำระเงิน และฐานงานส่งของ",
    "unlockReputation": 0,
    "slotCost": [
     6000,
     7000,
     8500
    ],
    "upkeepPerDay": [
     90,
     165,
     235
    ],
    "capacity": [
     1,
     2,
     3
    ],
    "capacityUnitTh": "เคาน์เตอร์บริการ",
    "useMinutes": 8,
    "staff": {
     "min": [
      1,
      1,
      1
     ],
     "recommended": [
      1,
      2,
      3
     ],
     "roles": [
      "checkIn",
      "luggage",
      "roomDelivery"
     ]
    },
    "quality": [
     60,
     70,
     80
    ],
    "ambience": [
     0,
     3,
     5
    ],
    "satisfactionFactor": "service",
    "chargePerGuest": [
     0,
     0,
     0
    ],
    "noisy": false,
    "waitingSeats": [
     3,
     6,
     10
    ]
   },
   {
    "id": "tea-room",
    "nameTh": "ห้องชา",
    "functionTh": "ดื่มชา กินขนม ชมพิธีชา",
    "unlockReputation": 18,
    "slotCost": [
     10500,
     11500,
     13000
    ],
    "upkeepPerDay": [
     135,
     250,
     355
    ],
    "capacity": [
     2,
     4,
     7
    ],
    "capacityUnitTh": "ที่นั่ง",
    "useMinutes": 30,
    "staff": {
     "min": [
      1,
      1,
      1
     ],
     "recommended": [
      1,
      1,
      2
     ],
     "roles": [
      "teaCeremony"
     ]
    },
    "quality": [
     64,
     74,
     86
    ],
    "ambience": [
     4,
     7,
     10
    ],
    "satisfactionFactor": "facilities",
    "chargePerGuest": [
     280,
     320,
     360
    ],
    "noisy": false
   },
   {
    "id": "laundry",
    "nameTh": "ห้องซักผ้า",
    "functionTh": "ซักพับผ้าของห้องพักและบ่อ และฐานงานแม่บ้าน",
    "unlockReputation": 0,
    "slotCost": [
     6000,
     7000,
     7500
    ],
    "upkeepPerDay": [
     135,
     250,
     355
    ],
    "capacity": [
     3,
     7,
     12
    ],
    "capacityUnitTh": "ชุดผ้าต่อชั่วโมง",
    "useMinutes": 0,
    "staff": {
     "min": [
      1,
      1,
      1
     ],
     "recommended": [
      1,
      2,
      3
     ],
     "roles": [
      "housekeeping",
      "laundryFolding"
     ]
    },
    "quality": [
     60,
     70,
     80
    ],
    "ambience": [
     0,
     0,
     0
    ],
    "satisfactionFactor": "cleanliness",
    "chargePerGuest": [
     0,
     0,
     0
    ],
    "noisy": true
   },
   {
    "id": "yukata-rental",
    "nameTh": "ห้องเช่ายูกาตะ",
    "functionTh": "เช่าชุดใส่เดินเล่น",
    "unlockReputation": 24,
    "slotCost": [
     9000,
     10000,
     11500
    ],
    "upkeepPerDay": [
     105,
     195,
     280
    ],
    "capacity": [
     2,
     4,
     7
    ],
    "capacityUnitTh": "แขกพร้อมกัน",
    "useMinutes": 10,
    "staff": {
     "min": [
      1,
      1,
      1
     ],
     "recommended": [
      1,
      1,
      2
     ],
     "roles": [
      "yukataFitting"
     ]
    },
    "quality": [
     60,
     72,
     84
    ],
    "ambience": [
     2,
     4,
     7
    ],
    "satisfactionFactor": "facilities",
    "chargePerGuest": [
     300,
     340,
     380
    ],
    "noisy": false
   },
   {
    "id": "courtyard",
    "nameTh": "สวนในอาคาร",
    "functionTh": "เดินเล่น เพิ่มบรรยากาศทั้งเรียวกัง",
    "unlockReputation": 14,
    "slotCost": [
     7500,
     10500,
     15000
    ],
    "upkeepPerDay": [
     120,
     240,
     375
    ],
    "capacity": [
     4,
     8,
     14
    ],
    "capacityUnitTh": "แขกพร้อมกัน",
    "useMinutes": 25,
    "staff": {
     "min": [
      0,
      0,
      0
     ],
     "recommended": [
      1,
      1,
      2
     ],
     "roles": [
      "gardening"
     ]
    },
    "quality": [
     62,
     75,
     90
    ],
    "ambience": [
     8,
     17,
     28
    ],
    "satisfactionFactor": "facilities",
    "chargePerGuest": [
     0,
     0,
     0
    ],
    "noisy": false
   },
   {
    "id": "massage",
    "nameTh": "ห้องนวด",
    "functionTh": "นวดผ่อนคลาย ลดความหงุดหงิด",
    "unlockReputation": 32,
    "slotCost": [
     13500,
     14500,
     16500
    ],
    "upkeepPerDay": [
     150,
     280,
     400
    ],
    "capacity": [
     1,
     2,
     3
    ],
    "capacityUnitTh": "เตียง",
    "useMinutes": 45,
    "staff": {
     "min": [
      1,
      1,
      1
     ],
     "recommended": [
      1,
      2,
      3
     ],
     "roles": [
      "massage"
     ]
    },
    "quality": [
     66,
     76,
     86
    ],
    "ambience": [
     2,
     3,
     4
    ],
    "satisfactionFactor": "facilities",
    "chargePerGuest": [
     650,
     720,
     790
    ],
    "noisy": false
   },
   {
    "id": "workshop",
    "nameTh": "ห้องซ่อมบำรุง",
    "functionTh": "ซ่อมห้องเองแทนการจ้างช่างนอก",
    "unlockReputation": 0,
    "slotCost": [
     7500,
     8500,
     10000
    ],
    "upkeepPerDay": [
     120,
     225,
     325
    ],
    "capacity": [
     12,
     26,
     42
    ],
    "capacityUnitTh": "ช่องที่ดูแลได้",
    "useMinutes": 0,
    "staff": {
     "min": [
      1,
      1,
      1
     ],
     "recommended": [
      1,
      1,
      2
     ],
     "roles": [
      "repair"
     ]
    },
    "quality": [
     60,
     68,
     76
    ],
    "ambience": [
     0,
     0,
     0
    ],
    "satisfactionFactor": "condition",
    "chargePerGuest": [
     0,
     0,
     0
    ],
    "noisy": true
   }
  ]
 },
 "animals": {
  "schemaVersion": 1,
  "notes": "ตัวเลขเริ่มต้นเพื่อทดสอบ ต้องจูนทีหลัง; id ตรงกับชื่อไฟล์สไปรต์ {id}-staff.png และ {id}-guest.png",
  "imageSet": "placeholder",
  "spritePath": "design/{set}/animals/{id}-{outfit}.png",
  "skillLabelsTh": {
   "checkIn": "ต้อนรับและเช็กอิน",
   "luggage": "รับฝากกระเป๋า",
   "roomDelivery": "ส่งของตามห้อง",
   "serving": "เสิร์ฟอาหาร",
   "cooking": "ทำอาหาร",
   "ingredientPrep": "เตรียมวัตถุดิบ",
   "housekeeping": "จัดห้องและเปลี่ยนผ้า",
   "laundryFolding": "พับและจัดเก็บผ้า",
   "onsenCare": "ดูแลบ่อออนเซ็น",
   "towelCare": "จัดผ้าเช็ดตัวและจุดล้างตัว",
   "souvenirAdvice": "แนะนำของฝาก",
   "stockWrapping": "จัดชั้นและห่อของ",
   "teaCeremony": "ชงชาและสาธิตพิธีชา",
   "gardening": "ดูแลสวน",
   "massage": "ดูแลห้องนวด",
   "repair": "ซ่อมบำรุง",
   "yukataFitting": "เลือกและวัดชุดยูกาตะ"
  },
  "skillLevels": {
   "start": {
    "primary": 3,
    "secondary": 2,
    "other": 1
   },
   "cap": {
    "primary": 5,
    "secondary": 4,
    "other": 3
   },
   "speedMultiplierByLevel": [
    0.7,
    0.85,
    1,
    1.15,
    1.3
   ],
   "qualityByLevel": [
    40,
    55,
    70,
    82,
    94
   ],
   "xpPerWorkHour": 1,
   "xpToNextLevel": [
    40,
    80,
    140,
    220
   ]
  },
  "animals": [
   {
    "id": "calico-cat",
    "nameTh": "แมวสามสี",
    "heightPercent": 95,
    "spriteHeightPx": 190,
    "personalityTh": "สุขุม ช่างสังเกต",
    "minReputation": 0,
    "staff": {
     "trait": {
      "nameTh": "ช่างสังเกต",
      "effects": {
       "serviceScore": 6
      }
     },
     "primarySkill": "checkIn",
     "secondarySkills": [
      "yukataFitting",
      "serving"
     ],
     "wagePerDay": 720,
     "fatiguePerWorkHour": 3.9,
     "recoveryPerSleepHour": 12,
     "walkSpeedMultiplier": 1
    },
    "guest": {
     "spawnWeight": 10,
     "patienceMultiplier": 1,
     "favoriteSeasons": [],
     "primaryLike": {
      "labelTh": "ห้องเงียบ",
      "check": {
       "type": "quietRoom"
      }
     },
     "secondaryLike": {
      "labelTh": "สวนให้นั่งมอง",
      "check": {
       "type": "facilityUsed",
       "room": "courtyard"
      }
     }
    }
   },
   {
    "id": "fox",
    "nameTh": "จิ้งจอก",
    "heightPercent": 100,
    "spriteHeightPx": 200,
    "personalityTh": "คุยเก่ง คล่องตัว",
    "minReputation": 0,
    "staff": {
     "trait": {
      "nameTh": "คุยเก่ง",
      "effects": {
       "patienceGain": 6
      }
     },
     "primarySkill": "serving",
     "secondarySkills": [
      "souvenirAdvice",
      "checkIn"
     ],
     "wagePerDay": 740,
     "fatiguePerWorkHour": 4.2,
     "recoveryPerSleepHour": 12,
     "walkSpeedMultiplier": 1.1
    },
    "guest": {
     "spawnWeight": 10,
     "patienceMultiplier": 1.05,
     "favoriteSeasons": [
      "autumn"
     ],
     "primaryLike": {
      "labelTh": "ชุดอาหารตามฤดู",
      "check": {
       "type": "consumedTag",
       "tag": "seasonalMeal"
      }
     },
     "secondaryLike": {
      "labelTh": "ชุดยูกาตะ",
      "check": {
       "type": "facilityUsed",
       "room": "yukata-rental"
      }
     }
    }
   },
   {
    "id": "rabbit",
    "nameTh": "กระต่าย",
    "heightPercent": 90,
    "spriteHeightPx": 180,
    "personalityTh": "ว่องไว ใส่ใจรายละเอียด",
    "minReputation": 0,
    "staff": {
     "trait": {
      "nameTh": "มือไว",
      "effects": {
       "speed": 0.1
      }
     },
     "primarySkill": "housekeeping",
     "secondarySkills": [
      "laundryFolding",
      "roomDelivery"
     ],
     "wagePerDay": 680,
     "fatiguePerWorkHour": 4.6,
     "recoveryPerSleepHour": 13,
     "walkSpeedMultiplier": 1.15
    },
    "guest": {
     "spawnWeight": 10,
     "patienceMultiplier": 1.05,
     "favoriteSeasons": [
      "spring"
     ],
     "primaryLike": {
      "labelTh": "ห้องสะอาด",
      "check": {
       "type": "cleanlinessAtLeast",
       "room": "guest-room",
       "value": 90
      }
     },
     "secondaryLike": {
      "labelTh": "บ่อสะอาด",
      "check": {
       "type": "cleanlinessAtLeast",
       "room": "onsen",
       "value": 90
      }
     }
    }
   },
   {
    "id": "panda",
    "nameTh": "แพนด้า",
    "heightPercent": 105,
    "spriteHeightPx": 210,
    "personalityTh": "ใจเย็น พิถีพิถัน",
    "minReputation": 0,
    "staff": {
     "trait": {
      "nameTh": "พิถีพิถัน",
      "effects": {
       "quality": 6,
       "speed": -0.1
      }
     },
     "primarySkill": "cooking",
     "secondarySkills": [
      "teaCeremony",
      "ingredientPrep"
     ],
     "wagePerDay": 860,
     "fatiguePerWorkHour": 3.9,
     "recoveryPerSleepHour": 11,
     "walkSpeedMultiplier": 0.85
    },
    "guest": {
     "spawnWeight": 8,
     "patienceMultiplier": 0.85,
     "favoriteSeasons": [
      "winter"
     ],
     "primaryLike": {
      "labelTh": "ชาร้อน",
      "check": {
       "type": "consumedTag",
       "tag": "hotTea"
      }
     },
     "secondaryLike": {
      "labelTh": "ร้านอาหารสะอาด",
      "check": {
       "type": "cleanlinessAtLeast",
       "room": "restaurant",
       "value": 85
      }
     }
    }
   },
   {
    "id": "bear",
    "nameTh": "หมี",
    "heightPercent": 110,
    "spriteHeightPx": 220,
    "personalityTh": "อดทน ชอบจัดของ",
    "minReputation": 0,
    "staff": {
     "trait": {
      "nameTh": "จัดเครื่องมือเป็นระเบียบ",
      "effects": {
       "wasteRate": -0.1
      }
     },
     "primarySkill": "repair",
     "secondarySkills": [
      "luggage",
      "stockWrapping"
     ],
     "wagePerDay": 800,
     "fatiguePerWorkHour": 3.2,
     "recoveryPerSleepHour": 11,
     "walkSpeedMultiplier": 0.9
    },
    "guest": {
     "spawnWeight": 7,
     "patienceMultiplier": 0.85,
     "favoriteSeasons": [
      "autumn"
     ],
     "primaryLike": {
      "labelTh": "ฟูกนุ่ม",
      "check": {
       "type": "housekeepingQualityAtLeast",
       "value": 70
      }
     },
     "secondaryLike": {
      "labelTh": "บ่อกว้าง",
      "check": {
       "type": "facilitySizeAtLeast",
       "room": "onsen",
       "size": 2
      }
     }
    }
   },
   {
    "id": "otter",
    "nameTh": "นาก",
    "heightPercent": 90,
    "spriteHeightPx": 180,
    "personalityTh": "ร่าเริง รักน้ำ",
    "minReputation": 0,
    "staff": {
     "trait": {
      "nameTh": "ร่าเริง",
      "effects": {
       "patienceGain": 4
      }
     },
     "primarySkill": "onsenCare",
     "secondarySkills": [
      "towelCare",
      "ingredientPrep"
     ],
     "wagePerDay": 730,
     "fatiguePerWorkHour": 4.2,
     "recoveryPerSleepHour": 13,
     "walkSpeedMultiplier": 1.05
    },
    "guest": {
     "spawnWeight": 10,
     "patienceMultiplier": 1,
     "favoriteSeasons": [
      "summer"
     ],
     "primaryLike": {
      "labelTh": "บ่อน้ำอุ่นและสะอาด",
      "check": {
       "type": "cleanlinessAtLeast",
       "room": "onsen",
       "value": 85
      }
     },
     "secondaryLike": {
      "labelTh": "สวนมีบ่อน้ำ",
      "check": {
       "type": "facilitySizeAtLeast",
       "room": "courtyard",
       "size": 2
      }
     }
    }
   },
   {
    "id": "tanuki",
    "nameTh": "ทานูกิ",
    "heightPercent": 98,
    "spriteHeightPx": 196,
    "personalityTh": "เป็นกันเอง ชอบเล่าเรื่อง",
    "minReputation": 5,
    "staff": {
     "trait": {
      "nameTh": "นักเล่าเรื่อง",
      "effects": {
       "sales": 0.15,
       "speed": -0.05
      }
     },
     "primarySkill": "souvenirAdvice",
     "secondarySkills": [
      "serving",
      "cooking"
     ],
     "wagePerDay": 720,
     "fatiguePerWorkHour": 3.9,
     "recoveryPerSleepHour": 12,
     "walkSpeedMultiplier": 0.95
    },
    "guest": {
     "spawnWeight": 9,
     "patienceMultiplier": 0.9,
     "favoriteSeasons": [
      "autumn"
     ],
     "primaryLike": {
      "labelTh": "ขนมตามฤดู",
      "check": {
       "type": "consumedTag",
       "tag": "seasonalSweet"
      }
     },
     "secondaryLike": {
      "labelTh": "ซื้อของฝาก",
      "check": {
       "type": "facilityUsed",
       "room": "souvenir-shop"
      }
     }
    }
   },
   {
    "id": "red-panda",
    "nameTh": "แพนด้าแดง",
    "heightPercent": 96,
    "spriteHeightPx": 192,
    "personalityTh": "ละเอียด รักความเรียบร้อย",
    "minReputation": 10,
    "staff": {
     "trait": {
      "nameTh": "เรียบร้อย",
      "effects": {
       "quality": 4,
       "wasteRate": -0.2
      }
     },
     "primarySkill": "stockWrapping",
     "secondarySkills": [
      "yukataFitting",
      "housekeeping"
     ],
     "wagePerDay": 700,
     "fatiguePerWorkHour": 3.9,
     "recoveryPerSleepHour": 12,
     "walkSpeedMultiplier": 1
    },
    "guest": {
     "spawnWeight": 8,
     "patienceMultiplier": 1,
     "favoriteSeasons": [
      "winter"
     ],
     "primaryLike": {
      "labelTh": "เครื่องปั้นดินเผา",
      "check": {
       "type": "consumedTag",
       "tag": "pottery"
      }
     },
     "secondaryLike": {
      "labelTh": "ห้องสะอาด",
      "check": {
       "type": "cleanlinessAtLeast",
       "room": "guest-room",
       "value": 90
      }
     }
    }
   },
   {
    "id": "shiba",
    "nameTh": "ชิบะอินุ",
    "heightPercent": 101,
    "spriteHeightPx": 202,
    "personalityTh": "กระตือรือร้น ชอบช่วยเหลือ",
    "minReputation": 5,
    "staff": {
     "trait": {
      "nameTh": "เรียนรู้ไว",
      "effects": {
       "xpRate": 0.2
      }
     },
     "primarySkill": "luggage",
     "secondarySkills": [
      "checkIn",
      "roomDelivery"
     ],
     "wagePerDay": 700,
     "fatiguePerWorkHour": 4.2,
     "recoveryPerSleepHour": 13,
     "walkSpeedMultiplier": 1.1
    },
    "guest": {
     "spawnWeight": 9,
     "patienceMultiplier": 0.95,
     "favoriteSeasons": [
      "spring"
     ],
     "primaryLike": {
      "labelTh": "มุมพักริมหน้าต่าง",
      "check": {
       "type": "facilitySizeAtLeast",
       "room": "guest-room",
       "size": 3
      }
     },
     "secondaryLike": {
      "labelTh": "เดินเล่นในสวน",
      "check": {
       "type": "facilityUsed",
       "room": "courtyard"
      }
     }
    }
   },
   {
    "id": "macaque",
    "nameTh": "ลิงญี่ปุ่น",
    "heightPercent": 97,
    "spriteHeightPx": 194,
    "personalityTh": "ช่างลอง คล่องมือ",
    "minReputation": 10,
    "staff": {
     "trait": {
      "nameTh": "ช่างลอง",
      "effects": {
       "speed": 0.1,
       "quality": -3,
       "xpRate": 0.1
      }
     },
     "primarySkill": "ingredientPrep",
     "secondarySkills": [
      "cooking",
      "repair"
     ],
     "wagePerDay": 710,
     "fatiguePerWorkHour": 4.2,
     "recoveryPerSleepHour": 12,
     "walkSpeedMultiplier": 1.05
    },
    "guest": {
     "spawnWeight": 9,
     "patienceMultiplier": 1.1,
     "favoriteSeasons": [
      "winter"
     ],
     "primaryLike": {
      "labelTh": "แช่ออนเซ็น (ครบสองรอบ)",
      "check": {
       "type": "facilityUsed",
       "room": "onsen",
       "minVisits": 2
      }
     },
     "secondaryLike": {
      "labelTh": "ชุดอาหารตามฤดู",
      "check": {
       "type": "consumedTag",
       "tag": "seasonalMeal"
      }
     }
    }
   },
   {
    "id": "sika-deer",
    "nameTh": "กวางซิก้า",
    "heightPercent": 110,
    "spriteHeightPx": 220,
    "personalityTh": "อ่อนโยน รักต้นไม้",
    "minReputation": 10,
    "staff": {
     "trait": {
      "nameTh": "อ่อนโยน",
      "effects": {
       "patienceGain": 4
      }
     },
     "primarySkill": "gardening",
     "secondarySkills": [
      "serving",
      "teaCeremony"
     ],
     "wagePerDay": 720,
     "fatiguePerWorkHour": 3.5,
     "recoveryPerSleepHour": 13,
     "walkSpeedMultiplier": 1
    },
    "guest": {
     "spawnWeight": 8,
     "patienceMultiplier": 0.85,
     "favoriteSeasons": [
      "autumn"
     ],
     "primaryLike": {
      "labelTh": "วิวใบไม้เปลี่ยนสี",
      "check": {
       "type": "all",
       "checks": [
        {
         "type": "season",
         "season": "autumn"
        },
        {
         "type": "any",
         "checks": [
          {
           "type": "facilitySizeAtLeast",
           "room": "guest-room",
           "size": 3
          },
          {
           "type": "facilitySizeAtLeast",
           "room": "courtyard",
           "size": 3
          }
         ]
        }
       ]
      }
     },
     "secondaryLike": {
      "labelTh": "สวนสงบ",
      "check": {
       "type": "facilityUsed",
       "room": "courtyard"
      }
     }
    }
   },
   {
    "id": "hedgehog",
    "nameTh": "เม่น",
    "heightPercent": 90,
    "spriteHeightPx": 180,
    "personalityTh": "ขี้อาย ตั้งใจทำงาน",
    "minReputation": 15,
    "staff": {
     "trait": {
      "nameTh": "ตั้งใจ",
      "effects": {
       "quality": 5,
       "patienceGain": -2
      }
     },
     "primarySkill": "laundryFolding",
     "secondarySkills": [
      "stockWrapping",
      "yukataFitting"
     ],
     "wagePerDay": 660,
     "fatiguePerWorkHour": 3.9,
     "recoveryPerSleepHour": 12,
     "walkSpeedMultiplier": 0.9
    },
    "guest": {
     "spawnWeight": 7,
     "patienceMultiplier": 0.95,
     "favoriteSeasons": [
      "spring"
     ],
     "primaryLike": {
      "labelTh": "มุมชาส่วนตัว",
      "check": {
       "type": "occupancyAtMost",
       "room": "tea-room",
       "value": 2
      }
     },
     "secondaryLike": {
      "labelTh": "ห้องเงียบ",
      "check": {
       "type": "quietRoom"
      }
     }
    }
   },
   {
    "id": "flying-squirrel",
    "nameTh": "กระรอกบินญี่ปุ่น",
    "heightPercent": 91,
    "spriteHeightPx": 182,
    "personalityTh": "อยากรู้อยากเห็น ว่องไว",
    "minReputation": 15,
    "staff": {
     "trait": {
      "nameTh": "ว่องไว",
      "effects": {
       "speed": 0.08
      }
     },
     "primarySkill": "roomDelivery",
     "secondarySkills": [
      "housekeeping",
      "luggage"
     ],
     "wagePerDay": 690,
     "fatiguePerWorkHour": 4.8,
     "recoveryPerSleepHour": 14,
     "walkSpeedMultiplier": 1.25
    },
    "guest": {
     "spawnWeight": 7,
     "patienceMultiplier": 1.1,
     "favoriteSeasons": [
      "winter"
     ],
     "primaryLike": {
      "labelTh": "ห้องชั้นบน",
      "check": {
       "type": "guestRoomFloorAtLeast",
       "floor": 3
      }
     },
     "secondaryLike": {
      "labelTh": "ขนมตามฤดู",
      "check": {
       "type": "consumedTag",
       "tag": "seasonalSweet"
      }
     }
    }
   },
   {
    "id": "crane",
    "nameTh": "นกกระเรียนญี่ปุ่น",
    "heightPercent": 109,
    "spriteHeightPx": 218,
    "personalityTh": "สุภาพ มีสมาธิ",
    "minReputation": 15,
    "staff": {
     "trait": {
      "nameTh": "สมาธิดี",
      "effects": {
       "quality": 7,
       "speed": -0.1
      }
     },
     "primarySkill": "teaCeremony",
     "secondarySkills": [
      "gardening",
      "checkIn"
     ],
     "wagePerDay": 840,
     "fatiguePerWorkHour": 3.5,
     "recoveryPerSleepHour": 11,
     "walkSpeedMultiplier": 0.95
    },
    "guest": {
     "spawnWeight": 6,
     "patienceMultiplier": 0.9,
     "favoriteSeasons": [
      "winter"
     ],
     "primaryLike": {
      "labelTh": "สวนสงบ",
      "check": {
       "type": "occupancyAtMost",
       "room": "courtyard",
       "value": 4
      }
     },
     "secondaryLike": {
      "labelTh": "ชาร้อน",
      "check": {
       "type": "consumedTag",
       "tag": "hotTea"
      }
     }
    }
   },
   {
    "id": "harbor-seal",
    "nameTh": "แมวน้ำลายจุด",
    "heightPercent": 94,
    "spriteHeightPx": 188,
    "personalityTh": "สบาย ๆ เข้ากับคนง่าย",
    "minReputation": 20,
    "staff": {
     "trait": {
      "nameTh": "สบาย ๆ",
      "effects": {
       "patienceGain": 3,
       "speed": -0.05
      }
     },
     "primarySkill": "towelCare",
     "secondarySkills": [
      "onsenCare",
      "massage"
     ],
     "wagePerDay": 680,
     "fatiguePerWorkHour": 3.5,
     "recoveryPerSleepHour": 12,
     "walkSpeedMultiplier": 0.8
    },
    "guest": {
     "spawnWeight": 7,
     "patienceMultiplier": 0.8,
     "favoriteSeasons": [
      "summer"
     ],
     "primaryLike": {
      "labelTh": "บ่อกว้าง",
      "check": {
       "type": "facilitySizeAtLeast",
       "room": "onsen",
       "size": 2
      }
     },
     "secondaryLike": {
      "labelTh": "นวดผ่อนคลาย",
      "check": {
       "type": "facilityUsed",
       "room": "massage"
      }
     }
    }
   },
   {
    "id": "goat",
    "nameTh": "แพะญี่ปุ่น",
    "heightPercent": 104,
    "spriteHeightPx": 208,
    "personalityTh": "หนักแน่น มือเบา",
    "minReputation": 30,
    "staff": {
     "trait": {
      "nameTh": "มือเบา",
      "effects": {
       "quality": 4
      }
     },
     "primarySkill": "massage",
     "secondarySkills": [
      "gardening",
      "repair"
     ],
     "wagePerDay": 850,
     "fatiguePerWorkHour": 3.5,
     "recoveryPerSleepHour": 11,
     "walkSpeedMultiplier": 0.95
    },
    "guest": {
     "spawnWeight": 6,
     "patienceMultiplier": 0.9,
     "favoriteSeasons": [
      "spring"
     ],
     "primaryLike": {
      "labelTh": "ฟูกกับชาสมุนไพร",
      "check": {
       "type": "all",
       "checks": [
        {
         "type": "housekeepingQualityAtLeast",
         "value": 70
        },
        {
         "type": "consumedTag",
         "tag": "herbalTea"
        }
       ]
      }
     },
     "secondaryLike": {
      "labelTh": "นวดผ่อนคลาย",
      "check": {
       "type": "facilityUsed",
       "room": "massage"
      }
     }
    }
   }
  ]
 },
 "menus": {
  "schemaVersion": 1,
  "notes": "เมนูจัดการพนักงาน อาหาร ลูกค้า (ขั้นที่ 4) เก็บเฉพาะโครงหน้าจอ เกณฑ์แสดงผล และค่าตั้งต้นของผู้เล่น ตัวเลขเศรษฐกิจอยู่ใน economy.json; below = ค่าน้อยกว่านี้ใช้แถบนี้ แถบสุดท้ายใช้ 101 หรือ null; tone = good|ok|warn|bad",
  "common": {
   "refreshRealSeconds": 0.5,
   "toastRealSeconds": 3,
   "badgeMax": 9,
   "pauseWhileConfirmOpen": true,
   "keepScrollOnRefresh": true,
   "confirmWhenCashAfterBelowFixedCostDays": 1,
   "holdToRepeat": {
    "delayMs": 400,
    "everyMs": 120
   }
  },
  "menus": [
   {
    "id": "staff",
    "nameTh": "บริหารพนักงาน",
    "icon": "staff",
    "summaryTh": "พนักงาน {staffCount} ตัว · ค่าจ้างรวม ¥{wagesPerDay} ต่อวัน",
    "defaultTab": "team",
    "tabs": [
     {
      "id": "team",
      "labelTh": "ทีม {staffCount} ตัว",
      "columns": [
       "portrait",
       "name",
       "role",
       "room",
       "fatigue",
       "mood",
       "wage"
      ],
      "sorts": [
       "needsAttention",
       "fatigue",
       "role",
       "wage"
      ],
      "filters": [
       "all",
       "unassigned",
       "tired",
       "onLeave"
      ],
      "emptyTh": "ยังไม่มีพนักงาน ดูผู้สมัครเพื่อจ้างตัวแรก"
     },
     {
      "id": "applicants",
      "labelTh": "ผู้สมัคร {candidateCount} ตัว",
      "columns": [
       "portrait",
       "name",
       "primarySkill",
       "trait",
       "matchRoom",
       "wage",
       "hireFee"
      ],
      "sorts": [
       "shortageMatch",
       "wage"
      ],
      "filters": [
       "all"
      ],
      "emptyTh": "วันนี้ไม่มีผู้สมัครแล้ว รายชื่อใหม่มาตอน {candidateRefreshHour}"
     }
    ]
   },
   {
    "id": "food",
    "nameTh": "บริหารอาหาร",
    "icon": "food",
    "summaryTh": "เปิดขาย {activeMenuCount}/{maxActiveMenu} เมนู · คลัง {storageUsed}/{storageCapacity} หน่วย",
    "defaultTab": "menu",
    "tabs": [
     {
      "id": "menu",
      "labelTh": "เมนู {activeMenuCount} รายการ",
      "columns": [
       "name",
       "meals",
       "stockPortions",
       "quality",
       "price",
       "margin",
       "active"
      ],
      "sorts": [
       "meal",
       "margin",
       "soldYesterday"
      ],
      "filters": [
       "active",
       "all",
       "breakfast",
       "lunch",
       "dinner",
       "tea"
      ],
      "emptyTh": "ยังไม่เปิดขายเมนูใด แขกจะไม่ได้กินอาหาร"
     },
     {
      "id": "stock",
      "labelTh": "วัตถุดิบ",
      "columns": [
       "name",
       "units",
       "daysCover",
       "freshness",
       "expiresInDays",
       "incoming",
       "autoOrder"
      ],
      "sorts": [
       "daysCover",
       "expiresInDays",
       "name"
      ],
      "filters": [
       "all",
       "low",
       "expiring"
      ],
      "emptyTh": "คลังว่าง"
     },
     {
      "id": "queue",
      "labelTh": "คิวครัว",
      "columns": [
       "dish",
       "guest",
       "room",
       "state",
       "waitMinutes",
       "etaMinutes"
      ],
      "sorts": [
       "queueOrder"
      ],
      "filters": [
       "all",
       "kitchen",
       "tea-room"
      ],
      "emptyTh": "ไม่มีจานค้างในคิว"
     }
    ]
   },
   {
    "id": "guests",
    "nameTh": "บริหารลูกค้า",
    "icon": "guests",
    "summaryTh": "ผู้เข้าพัก {overnightCount} ตัว · ไปกลับ {dayCount} ตัว · ความพึงพอใจ {satisfactionNow}%",
    "defaultTab": "staying",
    "tabs": [
     {
      "id": "staying",
      "labelTh": "ผู้เข้าพัก",
      "columns": [
       "portrait",
       "animal",
       "segment",
       "need",
       "patience",
       "roomNumber",
       "bill"
      ],
      "sorts": [
       "patience",
       "arrival",
       "roomNumber"
      ],
      "filters": [
       "all",
       "overnight",
       "day-visitor",
       "irritated"
      ],
      "emptyTh": "ยังไม่มีแขก แขกไปกลับเริ่มมา {dayArrivalStart}"
     },
     {
      "id": "reviews",
      "labelTh": "รีวิว",
      "columns": [
       "stars",
       "animal",
       "segment",
       "text",
       "day",
       "reputationDelta"
      ],
      "sorts": [
       "newest",
       "lowest"
      ],
      "filters": [
       "all",
       "5",
       "4",
       "3",
       "2",
       "1"
      ],
      "emptyTh": "ยังไม่มีรีวิว แขกรีวิวหลังจ่ายเงิน"
     },
     {
      "id": "prices",
      "labelTh": "ราคาห้อง",
      "columns": [
       "category",
       "basePrice",
       "multiplier",
       "priceNow",
       "demandForecast",
       "valueScore"
      ],
      "sorts": [],
      "filters": [],
      "emptyTh": ""
     }
    ]
   }
  ],
  "details": [
   {
    "id": "animal",
    "nameTh": "รายละเอียดสัตว์",
    "openFrom": [
     "staff.team",
     "staff.applicants"
    ],
    "fields": [
     "role",
     "room",
     "mood",
     "fatigue",
     "skills",
     "xp",
     "workDaysInRow",
     "wage",
     "trait"
    ]
   },
   {
    "id": "dish",
    "nameTh": "รายละเอียดเมนู",
    "openFrom": [
     "food.menu"
    ],
    "fields": [
     "ingredients",
     "cost",
     "price",
     "margin",
     "qualityParts",
     "soldLast3Days",
     "likedBy"
    ]
   },
   {
    "id": "guest",
    "nameTh": "รายละเอียดลูกค้า",
    "openFrom": [
     "guests.staying"
    ],
    "fields": [
     "segment",
     "plan",
     "likes",
     "patience",
     "irritationReasons",
     "bill",
     "satisfactionParts",
     "leaveTime"
    ]
   }
  ],
  "actions": [
   {
    "id": "assign",
    "labelTh": "มอบหมาย",
    "tab": "staff.team",
    "kind": "primary",
    "confirm": "none",
    "cost": null,
    "blockedWhen": [],
    "effectTh": "ย้ายไปห้องที่เลือก ทำงานที่ค้างให้จบก่อน",
    "flow": "assign"
   },
   {
    "id": "rest",
    "labelTh": "ให้พัก",
    "tab": "staff.team",
    "kind": "secondary",
    "confirm": "whenRoomBelowMin",
    "cost": null,
    "blockedWhen": [
     "alreadyResting",
     "onLeave",
     "fatigueBelowResume"
    ],
    "effectTh": "พักจนความเหนื่อยลดถึง fatigue.resumeAt แล้วกลับห้องเดิม"
   },
   {
    "id": "give-leave",
    "labelTh": "ให้ลาพรุ่งนี้",
    "tab": "staff.team",
    "kind": "secondary",
    "confirm": "whenRoomBelowMin",
    "cost": null,
    "blockedWhen": [
     "onLeave",
     "leaveBooked"
    ],
    "effectTh": "หยุดเต็มวันถัดไป จ่ายค่าจ้างตาม leave.paidShareOfWage"
   },
   {
    "id": "approve-leave",
    "labelTh": "อนุญาตลา",
    "tab": "staff.team",
    "kind": "primary",
    "confirm": "none",
    "cost": null,
    "blockedWhen": [],
    "effectTh": "อารมณ์เปลี่ยนตาม mood.leaveApproved"
   },
   {
    "id": "refuse-leave",
    "labelTh": "ไม่อนุญาต",
    "tab": "staff.team",
    "kind": "secondary",
    "confirm": "none",
    "cost": null,
    "blockedWhen": [],
    "effectTh": "อารมณ์เปลี่ยนตาม mood.leaveRefused และขอใหม่วันถัดไป"
   },
   {
    "id": "temp-helper",
    "labelTh": "เรียกคนช่วยรายวัน",
    "tab": "staff.team",
    "kind": "secondary",
    "confirm": "whenCashLow",
    "cost": "staff.tempHelper.wagePerDay",
    "blockedWhen": [
     "roomStaffFull"
    ],
    "effectTh": "ประจำห้องที่ขาดคนถึงปิดบัญชี"
   },
   {
    "id": "auto-assign",
    "labelTh": "จัดให้อัตโนมัติ",
    "tab": "staff.team",
    "kind": "secondary",
    "confirm": "always",
    "cost": null,
    "blockedWhen": [
     "nothingToAssign"
    ],
    "effectTh": "แสดงรายการย้ายก่อนยืนยัน"
   },
   {
    "id": "dismiss",
    "labelTh": "ให้ออก",
    "tab": "staff.team",
    "kind": "danger",
    "confirm": "always",
    "cost": null,
    "blockedWhen": [],
    "effectTh": "จ่ายค่าจ้างของวันนี้แล้วออกทันที"
   },
   {
    "id": "hire",
    "labelTh": "จ้าง",
    "tab": "staff.applicants",
    "kind": "primary",
    "confirm": "whenCashLow",
    "cost": "hireFee",
    "blockedWhen": [
     "negativeCash",
     "notEnoughCash",
     "maxStaff"
    ],
    "effectTh": "เริ่มงานทันทีและเปิดหน้าเลือกห้อง"
   },
   {
    "id": "toggle-dish",
    "labelTh": "เปิดขาย / หยุดขาย",
    "tab": "food.menu",
    "kind": "toggle",
    "confirm": "whenLastDishOfMeal",
    "cost": null,
    "blockedWhen": [
     "maxActiveMenu",
     "dishLocked",
     "outOfSeason",
     "noMadeAtRoom"
    ],
    "effectTh": "มีผลกับจานที่ยังไม่สั่ง"
   },
   {
    "id": "dish-price",
    "labelTh": "ตั้งราคา",
    "tab": "food.menu",
    "kind": "primary",
    "confirm": "none",
    "cost": null,
    "blockedWhen": [],
    "effectTh": "ราคาเฉพาะเมนู ใช้แทนตัวคูณหมวดอาหาร",
    "flow": "price"
   },
   {
    "id": "auto-order",
    "labelTh": "สั่งอัตโนมัติ",
    "tab": "food.stock",
    "kind": "toggle",
    "confirm": "none",
    "cost": null,
    "blockedWhen": [],
    "effectTh": "เปิดหรือปิดรายวัตถุดิบ"
   },
   {
    "id": "order",
    "labelTh": "สั่งเพิ่ม",
    "tab": "food.stock",
    "kind": "primary",
    "confirm": "whenCashLow",
    "cost": "orderCost",
    "blockedWhen": [
     "notEnoughCash",
     "storageFull"
    ],
    "effectTh": "หักเงินทันที ของถึงตาม food.orderArrivesHour"
   },
   {
    "id": "emergency-order",
    "labelTh": "สั่งด่วน",
    "tab": "food.stock",
    "kind": "secondary",
    "confirm": "always",
    "cost": "emergencyOrderCost",
    "blockedWhen": [
     "negativeCash",
     "notEnoughCash",
     "storageFull"
    ],
    "effectTh": "ได้ของทันทีในราคาคูณ food.emergencyPriceMultiplier"
   },
   {
    "id": "prioritize",
    "labelTh": "ทำก่อน",
    "tab": "food.queue",
    "kind": "secondary",
    "confirm": "none",
    "cost": null,
    "blockedWhen": [
     "alreadyCooking",
     "firstInQueue",
     "cooldown"
    ],
    "effectTh": "ย้ายจานไปต้นคิวที่รอ"
   },
   {
    "id": "view-guest",
    "labelTh": "ดูข้อมูล",
    "tab": "guests.staying",
    "kind": "primary",
    "confirm": "none",
    "cost": null,
    "blockedWhen": [],
    "effectTh": "เปิดรายละเอียดลูกค้า",
    "flow": "guest"
   },
   {
    "id": "locate",
    "labelTh": "ไปที่ตัว",
    "tab": "guests.staying",
    "kind": "secondary",
    "confirm": "none",
    "cost": null,
    "blockedWhen": [],
    "effectTh": "เลื่อนกล้องไปยังแขกและคงแผงไว้"
   },
   {
    "id": "open-cause",
    "labelTh": "ดูห้องต้นเหตุ",
    "tab": "guests.reviews",
    "kind": "secondary",
    "confirm": "none",
    "cost": null,
    "blockedWhen": [
     "roomRemoved"
    ],
    "effectTh": "เปิดรายละเอียดห้องที่ได้คะแนนต่ำสุดในรีวิว"
   },
   {
    "id": "set-price",
    "labelTh": "แก้ราคา",
    "tab": "guests.prices",
    "kind": "primary",
    "confirm": "none",
    "cost": null,
    "blockedWhen": [],
    "effectTh": "มีผลกับแขกที่มาถึงหลังยืนยัน แขกที่พักอยู่ใช้ราคาเดิม",
    "flow": "price"
   }
  ],
  "blockedReasonsTh": {
   "alreadyResting": "กำลังพักอยู่",
   "onLeave": "อยู่ระหว่างลาพัก",
   "fatigueBelowResume": "ยังไม่เหนื่อย",
   "leaveBooked": "จองวันลาไว้แล้ว",
   "roomStaffFull": "ห้องนี้มีคนครบแล้ว",
   "nothingToAssign": "ทุกห้องมีคนเหมาะสมแล้ว",
   "negativeCash": "เงินติดลบ ใช้ได้เมื่อเงินกลับเป็นบวก",
   "notEnoughCash": "เงินไม่พอ ขาดอีก ¥{missing}",
   "maxStaff": "พนักงานครบ {maxStaff} ตัวแล้ว",
   "maxActiveMenu": "เปิดขายครบ {maxActiveMenu} เมนูแล้ว",
   "dishLocked": "ต้องมีชื่อเสียง {unlockReputation}",
   "outOfSeason": "ขายได้เฉพาะฤดู{season}",
   "noMadeAtRoom": "ต้องมี{room}ก่อน",
   "storageFull": "คลังเหลือที่ {free} หน่วย",
   "alreadyCooking": "กำลังปรุงอยู่",
   "firstInQueue": "อยู่ต้นคิวแล้ว",
   "cooldown": "ใช้ได้อีกครั้งใน {minutes} นาทีเกม",
   "roomRemoved": "ห้องนี้ถูกรื้อแล้ว"
  },
  "staff": {
   "bands": {
    "fatigue": [
     {
      "below": 50,
      "id": "fresh",
      "labelTh": "สดชื่น",
      "tone": "good"
     },
     {
      "below": 70,
      "id": "tiring",
      "labelTh": "เริ่มเหนื่อย",
      "tone": "ok"
     },
     {
      "below": 90,
      "id": "tired",
      "labelTh": "เหนื่อย ควรพัก",
      "tone": "warn",
      "icon": "tired"
     },
     {
      "below": 101,
      "id": "exhausted",
      "labelTh": "หมดแรง",
      "tone": "bad",
      "icon": "tired"
     }
    ],
    "mood": [
     {
      "below": 15,
      "id": "burnout",
      "labelTh": "หมดใจ",
      "tone": "bad",
      "icon": "angry"
     },
     {
      "below": 30,
      "id": "low",
      "labelTh": "อารมณ์ไม่ดี",
      "tone": "warn",
      "icon": "angry"
     },
     {
      "below": 80,
      "id": "fine",
      "labelTh": "อารมณ์ดี",
      "tone": "ok",
      "icon": "neutral"
     },
     {
      "below": 101,
      "id": "great",
      "labelTh": "อารมณ์ดีมาก",
      "tone": "good",
      "icon": "happy"
     }
    ]
   },
   "statusesTh": {
    "working": "ทำงาน",
    "idle": "รองาน",
    "resting": "พัก",
    "sleeping": "นอน",
    "onLeave": "ลาพัก",
    "moodBreak": "หยุดพักใจ",
    "unassigned": "ยังไม่มีหน้าที่"
   },
   "statusPriority": [
    "moodBreak",
    "onLeave",
    "unassigned",
    "resting",
    "sleeping",
    "working",
    "idle"
   ],
   "autoAssign": {
    "roomPriority": [
     "reception",
     "laundry",
     "kitchen",
     "restaurant",
     "onsen",
     "workshop",
     "souvenir-shop",
     "tea-room",
     "yukata-rental",
     "massage",
     "courtyard"
    ],
    "moveAssignedStaff": false,
    "minSkillLevel": 1
   },
   "leave": {
    "answerDeadlineHour": 22,
    "defaultAtDeadline": "approve",
    "offerTempHelperWhenBelowMin": true
   }
  },
  "food": {
   "bands": {
    "quality": [
     {
      "below": 55,
      "id": "poor",
      "labelTh": "ต้องปรับปรุง",
      "tone": "bad"
     },
     {
      "below": 70,
      "id": "fair",
      "labelTh": "พอใช้",
      "tone": "warn"
     },
     {
      "below": 80,
      "id": "good",
      "labelTh": "ดี",
      "tone": "ok"
     },
     {
      "below": 101,
      "id": "great",
      "labelTh": "ดีมาก",
      "tone": "good"
     }
    ],
    "freshness": [
     {
      "below": 56,
      "id": "last",
      "labelTh": "วันสุดท้าย",
      "tone": "bad"
     },
     {
      "below": 80,
      "id": "aging",
      "labelTh": "ควรรีบใช้",
      "tone": "warn"
     },
     {
      "below": 101,
      "id": "fresh",
      "labelTh": "สด",
      "tone": "good"
     }
    ],
    "daysCover": [
     {
      "below": 0.5,
      "id": "critical",
      "labelTh": "ใกล้หมด",
      "tone": "bad"
     },
     {
      "below": 1,
      "id": "low",
      "labelTh": "ไม่พอทั้งวัน",
      "tone": "warn"
     },
     {
      "below": null,
      "id": "enough",
      "labelTh": "พอใช้",
      "tone": "good"
     }
    ]
   },
   "usageAverageDays": 3,
   "orderStepUnits": 5,
   "orderMaxUnitsPerPress": 50,
   "expiringWithinDays": 1,
   "prioritizeCooldownGameMinutes": 30,
   "queueStatesTh": {
    "waiting": "รอปรุง",
    "cooking": "กำลังปรุง",
    "serving": "กำลังเสิร์ฟ",
    "blocked": "ขาดวัตถุดิบ"
   }
  },
  "guests": {
   "bands": {
    "patience": [
     {
      "below": 20,
      "id": "leaving",
      "labelTh": "ใกล้ออกก่อน",
      "tone": "bad",
      "icon": "angry"
     },
     {
      "below": 40,
      "id": "irritated",
      "labelTh": "หงุดหงิด",
      "tone": "warn",
      "icon": "angry"
     },
     {
      "below": 70,
      "id": "okay",
      "labelTh": "เฉย ๆ",
      "tone": "ok",
      "icon": "neutral"
     },
     {
      "below": 101,
      "id": "happy",
      "labelTh": "พอใจ",
      "tone": "good",
      "icon": "happy"
     }
    ],
    "satisfaction": [
     {
      "below": 40,
      "id": "bad",
      "labelTh": "แย่",
      "tone": "bad",
      "icon": "angry"
     },
     {
      "below": 55,
      "id": "weak",
      "labelTh": "ต่ำ",
      "tone": "warn",
      "icon": "angry"
     },
     {
      "below": 70,
      "id": "okay",
      "labelTh": "พอใช้",
      "tone": "ok",
      "icon": "neutral"
     },
     {
      "below": 85,
      "id": "good",
      "labelTh": "ดี",
      "tone": "good",
      "icon": "happy"
     },
     {
      "below": 101,
      "id": "great",
      "labelTh": "ดีมาก",
      "tone": "good",
      "icon": "happy"
     }
    ]
   },
   "needsTh": {
    "checkIn": "รอเช็กอิน",
    "onsen": "อยากแช่ออนเซ็น",
    "food": "หิว รอมื้ออาหาร",
    "sleep": "อยากนอน",
    "checkout": "รอจ่ายเงิน",
    "souvenir-shop": "อยากซื้อของฝาก",
    "tea-room": "อยากดื่มชา",
    "yukata-rental": "อยากใส่ยูกาตะ",
    "courtyard": "อยากเดินเล่นในสวน",
    "massage": "อยากนวด"
   },
   "roomNumber": {
    "floorMultiplier": 100,
    "startAt": 1,
    "orderTh": "นับกลุ่มห้องพักจากซ้ายไปขวาในแต่ละชั้น"
   },
   "topBarReputation": {
    "showAs": "0-100",
    "withTierName": true
   },
   "reviews": {
    "keepLatest": 50,
    "averageLastDays": 7,
    "maxSentences": 2,
    "templatesTh": {
     "room": {
      "good": "ห้องพักนอนสบาย",
      "bad": "ห้องพักยังไม่น่านอน"
     },
     "onsen": {
      "good": "ออนเซ็นอุ่นสบาย",
      "bad": "ออนเซ็นไม่ค่อยผ่อนคลาย"
     },
     "food": {
      "good": "อาหารอร่อย",
      "bad": "อาหารยังไม่ถูกใจ"
     },
     "cleanliness": {
      "good": "สะอาดทุกมุม",
      "bad": "บางห้องไม่ค่อยสะอาด"
     },
     "service": {
      "good": "พนักงานดูแลดี",
      "bad": "รอนานไปหน่อย"
     },
     "facilities": {
      "good": "บรรยากาศน่าเดินเล่น",
      "bad": "มีอะไรให้ทำน้อยไป"
     },
     "value": {
      "good": "คุ้มราคา",
      "bad": "ราคาสูงไปนิด"
     }
    },
    "primaryLikeTh": "ได้{like}อย่างที่ชอบ",
    "earlyLeaveTh": "รอไม่ไหวเลยขอกลับก่อน"
   },
   "priceForecast": {
    "categoriesAffectingDemand": {
     "room": "overnight",
     "onsen": "day"
    },
    "warnWhenDemandBelow": 0.8
   }
  },
  "alerts": [
   {
    "id": "room-no-staff",
    "menu": "staff",
    "tab": "team",
    "priority": 1,
    "when": {
     "metric": "roomsBelowMinStaff",
     "op": ">",
     "value": 0
    },
    "textTh": "{count} ห้องขาดพนักงาน เปิดไม่ได้"
   },
   {
    "id": "leave-request",
    "menu": "staff",
    "tab": "team",
    "priority": 2,
    "when": {
     "metric": "pendingLeaveRequests",
     "op": ">",
     "value": 0
    },
    "textTh": "{name} ขอลาพรุ่งนี้"
   },
   {
    "id": "staff-tired",
    "menu": "staff",
    "tab": "team",
    "priority": 3,
    "when": {
     "metric": "tiredWorkers",
     "op": ">",
     "value": 0
    },
    "textTh": "{count} ตัวเหนื่อย ควรพัก"
   },
   {
    "id": "staff-unassigned",
    "menu": "staff",
    "tab": "team",
    "priority": 4,
    "when": {
     "metric": "unassignedStaff",
     "op": ">",
     "value": 0
    },
    "textTh": "{count} ตัวยังไม่มีหน้าที่"
   },
   {
    "id": "meal-no-dish",
    "menu": "food",
    "tab": "menu",
    "priority": 1,
    "when": {
     "metric": "mealsWithoutDish",
     "op": ">",
     "value": 0
    },
    "textTh": "มื้อ{meal}ไม่มีเมนูเปิดขาย"
   },
   {
    "id": "stock-critical",
    "menu": "food",
    "tab": "stock",
    "priority": 2,
    "when": {
     "metric": "ingredientsCritical",
     "op": ">",
     "value": 0
    },
    "textTh": "วัตถุดิบใกล้หมด · {ingredient}เหลือ {units} หน่วย"
   },
   {
    "id": "kitchen-late",
    "menu": "food",
    "tab": "queue",
    "priority": 2,
    "when": {
     "metric": "ordersPastGrace",
     "op": ">",
     "value": 0
    },
    "textTh": "{count} จานรอนานเกิน {graceMinutes} นาที"
   },
   {
    "id": "stock-expiring",
    "menu": "food",
    "tab": "stock",
    "priority": 4,
    "when": {
     "metric": "ingredientsExpiring",
     "op": ">",
     "value": 0
    },
    "textTh": "{ingredient}ใกล้หมดอายุ"
   },
   {
    "id": "guest-leaving",
    "menu": "guests",
    "tab": "staying",
    "priority": 1,
    "when": {
     "metric": "guestsNearLeaving",
     "op": ">",
     "value": 0
    },
    "textTh": "{count} ตัวใกล้ออกก่อนกำหนด"
   },
   {
    "id": "no-room-for-party",
    "menu": "guests",
    "tab": "prices",
    "priority": 3,
    "when": {
     "metric": "partiesTurnedAwayYesterday",
     "op": ">",
     "value": 0
    },
    "textTh": "เมื่อวานห้องไม่พอ {count} ตัว ควรเพิ่มห้องพัก"
   },
   {
    "id": "low-reviews",
    "menu": "guests",
    "tab": "reviews",
    "priority": 3,
    "when": {
     "metric": "lowStarReviewsToday",
     "op": ">=",
     "value": 2
    },
    "textTh": "วันนี้มีรีวิว 1–2 ดาว {count} รายการ"
   }
  ],
  "metricsTh": {
   "roomsBelowMinStaff": "ห้องที่คนประจำต่ำกว่า staff.min และไม่มีคนช่วย",
   "pendingLeaveRequests": "คำขอลาที่ยังไม่ตอบ",
   "tiredWorkers": "พนักงานที่กำลังทำงานและเหนื่อยถึง fatigue.breakAt",
   "unassignedStaff": "พนักงานที่ยังไม่มีห้อง",
   "mealsWithoutDish": "มื้อที่ไม่มีเมนูเปิดขายและมีวัตถุดิบพอหนึ่งจาน",
   "ingredientsCritical": "วัตถุดิบของเมนูที่เปิดขายซึ่งอยู่แถบ critical",
   "ordersPastGrace": "จานที่รอนานเกิน patience.waiting.food.graceMinutes",
   "ingredientsExpiring": "ล็อตที่เหลืออายุไม่เกิน food.expiringWithinDays",
   "guestsNearLeaving": "แขกที่ความอดทนอยู่แถบ leaving",
   "partiesTurnedAwayYesterday": "จำนวนตัวที่ไม่มีห้องวางทั้งกลุ่มเมื่อวาน",
   "lowStarReviewsToday": "รีวิว 1–2 ดาวที่ได้วันนี้"
  },
  "playerDefaults": {
   "priceMultipliers": {
    "room": 1,
    "onsen": 1,
    "food": 1,
    "souvenir": 1,
    "service": 1
   },
   "itemPriceOverrides": {},
   "activeMenu": [
    "morning-set",
    "udon",
    "tofu-hotpot",
    "fish-set",
    "spring-bamboo-rice"
   ],
   "autoSwapSeasonalDishes": true,
   "autoOrderAll": true,
   "autoOrderOff": [],
   "autoBreaks": true,
   "autoTempHelper": true
  }
 },
 "audio": {
  "schemaVersion": 1,
  "notes": "audioSet = placeholder คือยังไม่มีไฟล์เสียง เกมต้องเงียบและไม่โหลดอะไร; เวลาใน hours เป็นชั่วโมงในเกม; cooldownSec และ lengthSec เป็นวินาทีจริง",
  "audioSet": "placeholder",
  "audioPath": "game/assets/audio/{set}/{file}",
  "format": {
   "type": "mp3",
   "sampleRate": 44100,
   "music": {
    "channels": 2,
    "kbps": 128
   },
   "ambience": {
    "channels": 2,
    "kbps": 96
   },
   "sfx": {
    "channels": 1,
    "kbps": 96
   }
  },
  "volume": {
   "storageKey": "ryokan-animals.audio.v1",
   "defaults": {
    "muted": false,
    "master": 0.8,
    "music": 0.5,
    "ambience": 0.35,
    "sfx": 0.7
   },
   "step": 0.1,
   "labelsTh": {
    "muted": "ปิดเสียงทั้งหมด",
    "master": "เสียงรวม",
    "music": "เพลง",
    "ambience": "เสียงบรรยากาศ",
    "sfx": "เอฟเฟกต์"
   }
  },
  "mix": {
   "musicCrossfadeSec": 3,
   "loopCrossfadeSec": 2,
   "ambienceFadeSec": 1.5,
   "maxSfxVoices": 6,
   "maxRoomAmbience": 2,
   "duckMusicTo": 0.5,
   "duckOnPriority": 3,
   "duckFadeSec": 0.3
  },
  "fallbackByKind": {
   "sim": {
    "good": "notice-good",
    "bad": "notice-bad",
    "ask": "leave-request",
    "close": null,
    "": null
   },
   "ui": {
    "good": null,
    "bad": "action-error",
    "": null
   }
  },
  "music": [
   {
    "id": "day-spring",
    "file": "music/day-spring.mp3",
    "seasons": [
     "spring"
    ],
    "hours": [
     6,
     17
    ],
    "lengthSec": 90,
    "moodTh": "สดใส เบาๆ โคโตะกับขลุ่ย"
   },
   {
    "id": "day-summer",
    "file": "music/day-summer.mp3",
    "seasons": [
     "summer"
    ],
    "hours": [
     6,
     17
    ],
    "lengthSec": 90,
    "moodTh": "ร่าเริง จังหวะโปร่ง ชามิเซ็นกับเครื่องเคาะเบา"
   },
   {
    "id": "day-autumn",
    "file": "music/day-autumn.mp3",
    "seasons": [
     "autumn"
    ],
    "hours": [
     6,
     17
    ],
    "lengthSec": 90,
    "moodTh": "อบอุ่น ช้าลง โคโตะกับเชลโล"
   },
   {
    "id": "day-winter",
    "file": "music/day-winter.mp3",
    "seasons": [
     "winter"
    ],
    "hours": [
     6,
     17
    ],
    "lengthSec": 90,
    "moodTh": "นุ่ม เงียบ เปียโนกับกระดิ่งเล็ก"
   },
   {
    "id": "evening",
    "file": "music/evening.mp3",
    "seasons": [
     "spring",
     "summer",
     "autumn",
     "winter"
    ],
    "hours": [
     17,
     22
    ],
    "lengthSec": 75,
    "moodTh": "ผ่อนคลาย มื้อเย็นและโคมไฟ"
   },
   {
    "id": "night",
    "file": "music/night.mp3",
    "seasons": [
     "spring",
     "summer",
     "autumn",
     "winter"
    ],
    "hours": [
     22,
     6
    ],
    "lengthSec": 120,
    "moodTh": "เบามาก โน้ตห่างๆ ให้รู้ว่าแขกหลับ"
   }
  ],
  "ambience": [
   {
    "id": "garden-spring",
    "file": "ambience/garden-spring.mp3",
    "layer": "outdoor",
    "seasons": [
     "spring"
    ],
    "hours": [
     6,
     18
    ],
    "rooms": [],
    "lengthSec": 45,
    "gain": 0.8,
    "descTh": "นกร้องและลมอ่อน"
   },
   {
    "id": "garden-summer",
    "file": "ambience/garden-summer.mp3",
    "layer": "outdoor",
    "seasons": [
     "summer"
    ],
    "hours": [
     6,
     18
    ],
    "rooms": [],
    "lengthSec": 45,
    "gain": 0.7,
    "descTh": "จักจั่นไกลๆ และกระดิ่งลม"
   },
   {
    "id": "garden-autumn",
    "file": "ambience/garden-autumn.mp3",
    "layer": "outdoor",
    "seasons": [
     "autumn"
    ],
    "hours": [
     6,
     18
    ],
    "rooms": [],
    "lengthSec": 45,
    "gain": 0.8,
    "descTh": "ใบไม้แห้งและลม"
   },
   {
    "id": "garden-winter",
    "file": "ambience/garden-winter.mp3",
    "layer": "outdoor",
    "seasons": [
     "winter"
    ],
    "hours": [
     6,
     18
    ],
    "rooms": [],
    "lengthSec": 45,
    "gain": 0.7,
    "descTh": "ลมหนาวเบาๆ"
   },
   {
    "id": "night-insects",
    "file": "ambience/night-insects.mp3",
    "layer": "outdoor",
    "seasons": [
     "spring",
     "summer",
     "autumn"
    ],
    "hours": [
     18,
     6
    ],
    "rooms": [],
    "lengthSec": 45,
    "gain": 0.7,
    "descTh": "จิ้งหรีดและแมลงกลางคืน"
   },
   {
    "id": "night-snow",
    "file": "ambience/night-snow.mp3",
    "layer": "outdoor",
    "seasons": [
     "winter"
    ],
    "hours": [
     18,
     6
    ],
    "rooms": [],
    "lengthSec": 45,
    "gain": 0.6,
    "descTh": "คืนหิมะ ลมแผ่วเกือบเงียบ"
   },
   {
    "id": "room-onsen",
    "file": "ambience/room-onsen.mp3",
    "layer": "room",
    "seasons": [
     "spring",
     "summer",
     "autumn",
     "winter"
    ],
    "hours": [
     6,
     22
    ],
    "rooms": [
     "onsen"
    ],
    "lengthSec": 30,
    "gain": 0.9,
    "descTh": "น้ำไหลลงบ่อและไอน้ำ"
   },
   {
    "id": "room-kitchen",
    "file": "ambience/room-kitchen.mp3",
    "layer": "room",
    "seasons": [
     "spring",
     "summer",
     "autumn",
     "winter"
    ],
    "hours": [
     6,
     21
    ],
    "rooms": [
     "kitchen"
    ],
    "lengthSec": 30,
    "gain": 0.7,
    "descTh": "หั่นผัก หม้อเดือด"
   },
   {
    "id": "room-dining",
    "file": "ambience/room-dining.mp3",
    "layer": "room",
    "seasons": [
     "spring",
     "summer",
     "autumn",
     "winter"
    ],
    "hours": [
     6.5,
     21
    ],
    "rooms": [
     "restaurant",
     "tea-room"
    ],
    "lengthSec": 30,
    "gain": 0.6,
    "descTh": "ถ้วยชามกระทบกันเบาๆ ไม่มีเสียงพูดเป็นคำ"
   },
   {
    "id": "room-courtyard",
    "file": "ambience/room-courtyard.mp3",
    "layer": "room",
    "seasons": [
     "spring",
     "summer",
     "autumn",
     "winter"
    ],
    "hours": [
     6,
     22
    ],
    "rooms": [
     "courtyard"
    ],
    "lengthSec": 30,
    "gain": 0.8,
    "descTh": "น้ำหยดและกระบอกไผ่ตีหิน"
   }
  ],
  "sfx": [
   {
    "id": "ui-click",
    "file": "sfx/ui-click.mp3",
    "scope": "ui",
    "priority": 1,
    "cooldownSec": 0.05,
    "gain": 0.5,
    "lengthSec": 0.1,
    "hook": "ui: act",
    "eventTh": "กดปุ่มหรือสลับแท็บที่ไม่มีเสียงของตัวเอง",
    "descTh": "ไม้เคาะเบา"
   },
   {
    "id": "panel-open",
    "file": "sfx/panel-open.mp3",
    "scope": "ui",
    "priority": 1,
    "cooldownSec": 0.1,
    "gain": 0.5,
    "lengthSec": 0.3,
    "hook": "ui: openPanel",
    "eventTh": "เปิดแผงข้าง",
    "descTh": "เลื่อนประตูโชจิเปิด"
   },
   {
    "id": "panel-close",
    "file": "sfx/panel-close.mp3",
    "scope": "ui",
    "priority": 1,
    "cooldownSec": 0.1,
    "gain": 0.5,
    "lengthSec": 0.3,
    "hook": "ui: closePanel",
    "eventTh": "ปิดแผงข้าง",
    "descTh": "เลื่อนประตูโชจิปิด"
   },
   {
    "id": "dialog-ask",
    "file": "sfx/dialog-ask.mp3",
    "scope": "ui",
    "priority": 2,
    "cooldownSec": 0.3,
    "gain": 0.6,
    "lengthSec": 0.4,
    "hook": "ui: ask",
    "eventTh": "กล่องยืนยันเปิดขึ้น",
    "descTh": "โน้ตถามสองเสียง"
   },
   {
    "id": "action-error",
    "file": "sfx/action-error.mp3",
    "scope": "ui",
    "priority": 2,
    "cooldownSec": 0.3,
    "gain": 0.6,
    "lengthSec": 0.3,
    "hook": "main: apply, ui: act",
    "eventTh": "สร้าง ย้าย หรือสั่งงานไม่ได้",
    "descTh": "ไม้ทึบสองครั้ง ไม่แหลม"
   },
   {
    "id": "build-room",
    "file": "sfx/build-room.mp3",
    "scope": "ui",
    "priority": 2,
    "cooldownSec": 0.1,
    "gain": 0.8,
    "lengthSec": 0.8,
    "hook": "main: apply → sim.build",
    "eventTh": "สร้างห้องใหม่สำเร็จ",
    "descTh": "ค้อนไม้สองครั้งแล้ววางไม้"
   },
   {
    "id": "extend-room",
    "file": "sfx/extend-room.mp3",
    "scope": "ui",
    "priority": 2,
    "cooldownSec": 0.1,
    "gain": 0.8,
    "lengthSec": 1,
    "hook": "main: apply → sim.build",
    "eventTh": "ช่องใหม่ต่อกับห้องชนิดเดียวกันจนห้องกว้างขึ้น",
    "descTh": "ค้อนไม้แล้วโน้ตไล่ขึ้น"
   },
   {
    "id": "build-stairs",
    "file": "sfx/build-stairs.mp3",
    "scope": "ui",
    "priority": 2,
    "cooldownSec": 0.1,
    "gain": 0.8,
    "lengthSec": 0.6,
    "hook": "main: apply → sim.build",
    "eventTh": "วางบันไดสำเร็จ",
    "descTh": "ไม้วางซ้อนเป็นขั้น"
   },
   {
    "id": "move-room",
    "file": "sfx/move-room.mp3",
    "scope": "ui",
    "priority": 2,
    "cooldownSec": 0.1,
    "gain": 0.7,
    "lengthSec": 0.6,
    "hook": "main: apply → sim.move",
    "eventTh": "ย้ายห้องหรือบันไดสำเร็จ",
    "descTh": "ลากไม้แล้ววาง"
   },
   {
    "id": "demolish",
    "file": "sfx/demolish.mp3",
    "scope": "ui",
    "priority": 2,
    "cooldownSec": 0.1,
    "gain": 0.7,
    "lengthSec": 0.8,
    "hook": "main: apply → sim.demolish",
    "eventTh": "รื้อสำเร็จ",
    "descTh": "ถอดไม้และเหรียญเบาๆ"
   },
   {
    "id": "hire",
    "file": "sfx/hire.mp3",
    "scope": "ui",
    "priority": 2,
    "cooldownSec": 0.2,
    "gain": 0.7,
    "lengthSec": 0.8,
    "hook": "sim: hire, callTemp",
    "eventTh": "จ้างพนักงานหรือเรียกคนช่วยเอง",
    "descTh": "กระดิ่งต้อนรับสั้น"
   },
   {
    "id": "purchase",
    "file": "sfx/purchase.mp3",
    "scope": "ui",
    "priority": 2,
    "cooldownSec": 0.2,
    "gain": 0.6,
    "lengthSec": 0.4,
    "hook": "sim: outsource, emergencyOrder",
    "eventTh": "สั่งซ่อมหรือสั่งวัตถุดิบด่วน",
    "descTh": "เหรียญวางบนถาด"
   },
   {
    "id": "guest-arrive",
    "file": "sfx/guest-arrive.mp3",
    "scope": "world",
    "priority": 1,
    "cooldownSec": 2,
    "gain": 0.6,
    "lengthSec": 0.6,
    "hook": "sim: arrive",
    "eventTh": "กลุ่มแขกเดินเข้าร้าน (ครั้งเดียวต่อกลุ่ม)",
    "descTh": "กระดิ่งประตู"
   },
   {
    "id": "check-in",
    "file": "sfx/check-in.mp3",
    "scope": "world",
    "priority": 1,
    "cooldownSec": 1,
    "gain": 0.6,
    "lengthSec": 0.5,
    "hook": "sim: tickReception",
    "eventTh": "เช็กอินเสร็จ",
    "descTh": "ประทับตราและกุญแจ"
   },
   {
    "id": "onsen-enter",
    "file": "sfx/onsen-enter.mp3",
    "scope": "world",
    "priority": 1,
    "cooldownSec": 2,
    "gain": 0.6,
    "lengthSec": 0.7,
    "hook": "sim: begin",
    "eventTh": "แขกลงบ่อออนเซ็น",
    "descTh": "ลงน้ำเบาๆ"
   },
   {
    "id": "dish-served",
    "file": "sfx/dish-served.mp3",
    "scope": "world",
    "priority": 1,
    "cooldownSec": 1,
    "gain": 0.6,
    "lengthSec": 0.4,
    "hook": "sim: tickKitchen",
    "eventTh": "อาหารถึงโต๊ะ",
    "descTh": "วางชามไม้"
   },
   {
    "id": "souvenir-sold",
    "file": "sfx/souvenir-sold.mp3",
    "scope": "world",
    "priority": 1,
    "cooldownSec": 1,
    "gain": 0.6,
    "lengthSec": 0.4,
    "hook": "sim: sell",
    "eventTh": "ขายของฝากได้",
    "descTh": "ห่อกระดาษและเหรียญ"
   },
   {
    "id": "payment",
    "file": "sfx/payment.mp3",
    "scope": "world",
    "priority": 2,
    "cooldownSec": 0.8,
    "gain": 0.7,
    "lengthSec": 0.5,
    "hook": "sim: settle",
    "eventTh": "แขกจ่ายเงินตอนออก",
    "descTh": "เหรียญหลายเหรียญ"
   },
   {
    "id": "review-good",
    "file": "sfx/review-good.mp3",
    "scope": "world",
    "priority": 1,
    "cooldownSec": 2,
    "gain": 0.6,
    "lengthSec": 0.6,
    "hook": "sim: review",
    "eventTh": "ได้รีวิว 4–5 ดาว",
    "descTh": "โน้ตสดใสสองเสียง"
   },
   {
    "id": "review-bad",
    "file": "sfx/review-bad.mp3",
    "scope": "world",
    "priority": 2,
    "cooldownSec": 2,
    "gain": 0.6,
    "lengthSec": 0.6,
    "hook": "sim: review",
    "eventTh": "ได้รีวิว 1–2 ดาว",
    "descTh": "โน้ตต่ำลงสองเสียง"
   },
   {
    "id": "guest-leave-early",
    "file": "sfx/guest-leave-early.mp3",
    "scope": "world",
    "priority": 2,
    "cooldownSec": 2,
    "gain": 0.7,
    "lengthSec": 0.6,
    "hook": "sim: leaveEarly",
    "eventTh": "แขกหมดความอดทนและออกก่อนกำหนด",
    "descTh": "ถอนใจแบบการ์ตูน ไม่มีคำพูด"
   },
   {
    "id": "leave-request",
    "file": "sfx/leave-request.mp3",
    "scope": "notice",
    "priority": 2,
    "cooldownSec": 1,
    "gain": 0.7,
    "lengthSec": 0.7,
    "hook": "sim: closeStaff",
    "eventTh": "พนักงานขอลา",
    "descTh": "กระดาษและโน้ตถาม"
   },
   {
    "id": "skill-up",
    "file": "sfx/skill-up.mp3",
    "scope": "notice",
    "priority": 2,
    "cooldownSec": 1,
    "gain": 0.7,
    "lengthSec": 1,
    "hook": "sim: train",
    "eventTh": "ทักษะพนักงานขึ้นระดับ",
    "descTh": "โน้ตไล่ขึ้นสามเสียง"
   },
   {
    "id": "room-unlocked",
    "file": "sfx/room-unlocked.mp3",
    "scope": "notice",
    "priority": 3,
    "cooldownSec": 1,
    "gain": 0.8,
    "lengthSec": 1.5,
    "hook": "sim: setRep",
    "eventTh": "ปลดล็อกห้องใหม่",
    "descTh": "ทำนองสั้นฉลองพร้อมกลองเล็ก"
   },
   {
    "id": "tier-up",
    "file": "sfx/tier-up.mp3",
    "scope": "notice",
    "priority": 3,
    "cooldownSec": 1,
    "gain": 0.8,
    "lengthSec": 2,
    "hook": "sim: setRep",
    "eventTh": "ชื่อเสียงขึ้นขั้นใหม่",
    "descTh": "ทำนองฉลองยาวกว่าปลดล็อกห้อง"
   },
   {
    "id": "season-change",
    "file": "sfx/season-change.mp3",
    "scope": "notice",
    "priority": 3,
    "cooldownSec": 1,
    "gain": 0.8,
    "lengthSec": 2.5,
    "hook": "sim: closeDay",
    "eventTh": "เข้าฤดูใหม่",
    "descTh": "กระดิ่งลมไล่เสียง"
   },
   {
    "id": "day-profit",
    "file": "sfx/day-profit.mp3",
    "scope": "notice",
    "priority": 3,
    "cooldownSec": 1,
    "gain": 0.7,
    "lengthSec": 1.5,
    "hook": "sim: closeDay",
    "eventTh": "ปิดบัญชีวันนี้มีกำไรหรือเท่าทุน",
    "descTh": "ลูกคิดแล้วโน้ตขึ้น"
   },
   {
    "id": "day-loss",
    "file": "sfx/day-loss.mp3",
    "scope": "notice",
    "priority": 3,
    "cooldownSec": 1,
    "gain": 0.6,
    "lengthSec": 1.5,
    "hook": "sim: closeDay",
    "eventTh": "ปิดบัญชีวันนี้ขาดทุน",
    "descTh": "ลูกคิดแล้วโน้ตลงนุ่มๆ"
   },
   {
    "id": "bell-morning",
    "file": "sfx/bell-morning.mp3",
    "scope": "notice",
    "priority": 2,
    "cooldownSec": 1,
    "gain": 0.6,
    "lengthSec": 2,
    "hook": "sim: minute (06:00)",
    "eventTh": "ออนเซ็นและพนักงานเริ่มวัน",
    "descTh": "ระฆังวัดหนึ่งครั้ง"
   },
   {
    "id": "bell-night",
    "file": "sfx/bell-night.mp3",
    "scope": "notice",
    "priority": 2,
    "cooldownSec": 1,
    "gain": 0.5,
    "lengthSec": 2.5,
    "hook": "sim: minute (22:00)",
    "eventTh": "แขกเข้านอน",
    "descTh": "ระฆังวัดต่ำ เบา"
   },
   {
    "id": "notice-good",
    "file": "sfx/notice-good.mp3",
    "scope": "notice",
    "priority": 1,
    "cooldownSec": 1,
    "gain": 0.6,
    "lengthSec": 0.5,
    "hook": "sim: say (good)",
    "eventTh": "ข่าวดีที่ไม่มีเสียงของตัวเอง",
    "descTh": "โน้ตเดียวใส"
   },
   {
    "id": "notice-bad",
    "file": "sfx/notice-bad.mp3",
    "scope": "notice",
    "priority": 2,
    "cooldownSec": 1,
    "gain": 0.6,
    "lengthSec": 0.6,
    "hook": "sim: say (bad)",
    "eventTh": "ห้องปิดเพราะพนักงานเหนื่อย กู้เงิน ค่าจ้างค้าง หรือพนักงานหยุดเอง",
    "descTh": "โน้ตเดียวต่ำ"
   }
  ]
 },
 "events": {
  "schemaVersion": 1,
  "notes": "status = in-game คือเกมใช้ข้อมูลนี้แล้วผ่าน data.js (ตัด simulation ออก); guest.hidden = ไม่บอกว่าเป็นแขกตัวไหนจนกว่าจะจ่ายเงินออก; ตัวเลขเริ่มต้นต้องจูนทีหลัง; ตัวคูณ 1 = ไม่เปลี่ยน; reputation คือคะแนนก่อนลดตามกติกาผลบวกของรีวิว",
  "status": "in-game",
  "schedule": {
   "rollHour": 0,
   "chancePerDay": 0.4,
   "firstDay": 5,
   "maxActive": 1,
   "minQuietDays": 1,
   "guaranteeAfterQuietDays": 7,
   "noRepeatLast": 2,
   "announceHour": 7,
   "keepLog": 10
  },
  "reputationRules": {
   "gainDiminishes": true,
   "lossSharesReviewDailyCap": true,
   "maxGainPerEvent": 2,
   "maxLossPerEvent": 1.5
  },
  "metricsTh": {
   "guestSatisfaction": "ความพึงพอใจเฉลี่ยของแขกในเหตุการณ์ ตอนจ่ายเงินออก",
   "guestFoodScore": "คะแนนเฉลี่ยของมื้อที่แขกในเหตุการณ์ได้กินจริง ตอนจ่ายเงินออก มื้อที่พลาดไม่นับ แต่ถ้าไม่ได้กินเลยใช้คะแนนของมื้อที่พลาด",
   "dayAverageSatisfaction": "ความพึงพอใจเฉลี่ยของแขกทุกตัวที่ออกในช่วงเหตุการณ์",
   "lowestCleanliness": "ความสะอาดของช่องห้องที่ต่ำที่สุด ไม่นับบันได ตอนตรวจ"
  },
  "modifiersTh": {
   "dayDemand": "แขกไปกลับ",
   "overnightDemand": "แขกค้างคืนใหม่",
   "ingredientCost": "ราคาวัตถุดิบ",
   "onsenCapacity": "ความจุบ่อ",
   "extraDayGuests": "แขกไปกลับเพิ่ม (ตัว)"
  },
  "events": [
   {
    "id": "vip-stay",
    "nameTh": "แขกคนดังมาพัก",
    "kind": "guest",
    "minReputation": 15,
    "minDay": 5,
    "seasons": [],
    "weight": 12,
    "cooldownDays": 10,
    "leadDays": 1,
    "durationDays": 1,
    "requires": [
     "guest-room"
    ],
    "modifiers": {},
    "judge": {
     "metric": "guestSatisfaction",
     "at": "checkout"
    },
    "outcomes": {
     "good": {
      "min": 72,
      "reputation": 2,
      "cash": 1500,
      "textTh": "คนดังประทับใจและให้ทิปก้อนโต"
     },
     "bad": {
      "below": 62,
      "reputation": -1.5,
      "cash": 0,
      "textTh": "คนดังผิดหวังและเล่าให้คนอื่นฟัง"
     }
    },
    "choices": null,
    "guest": {
     "segment": "vip",
     "size": [
      1,
      2
     ],
     "nights": 1
    },
    "announceTh": "พรุ่งนี้มีคนดังมาพัก เตรียมห้องว่างและคนดูแลให้พร้อม"
   },
   {
    "id": "food-critic",
    "nameTh": "นักวิจารณ์อาหาร",
    "kind": "guest",
    "minReputation": 12,
    "minDay": 5,
    "seasons": [],
    "weight": 10,
    "cooldownDays": 10,
    "leadDays": 1,
    "durationDays": 1,
    "requires": [
     "guest-room",
     "restaurant",
     "kitchen"
    ],
    "modifiers": {},
    "judge": {
     "metric": "guestFoodScore",
     "at": "checkout"
    },
    "outcomes": {
     "good": {
      "min": 73,
      "reputation": 2,
      "cash": 0,
      "textTh": "นักวิจารณ์ชมว่าอาหารอร่อยจนต้องกลับมาอีก"
     },
     "bad": {
      "below": 68,
      "reputation": -1.5,
      "cash": 0,
      "textTh": "นักวิจารณ์เขียนว่าอาหารยังต้องปรับปรุง"
     }
    },
    "choices": null,
    "guest": {
     "segment": "foodie",
     "size": [
      1,
      1
     ],
     "nights": 1,
     "hidden": true
    },
    "announceTh": "มีข่าวว่านักวิจารณ์อาหารจะมาพัก แต่ไม่มีใครรู้ว่าเป็นแขกตัวไหน"
   },
   {
    "id": "travel-writer",
    "nameTh": "นักเขียนท่องเที่ยว",
    "kind": "guest",
    "minReputation": 25,
    "minDay": 5,
    "seasons": [],
    "weight": 8,
    "cooldownDays": 10,
    "leadDays": 1,
    "durationDays": 1,
    "requires": [
     "onsen"
    ],
    "modifiers": {},
    "judge": {
     "metric": "guestSatisfaction",
     "at": "checkout"
    },
    "outcomes": {
     "good": {
      "min": 76,
      "reputation": 1.5,
      "cash": 0,
      "textTh": "บทความแนะนำร้านออกแล้ว"
     },
     "bad": {
      "below": 66,
      "reputation": -1,
      "cash": 0,
      "textTh": "บทความบอกว่าร้านยังไม่น่าแวะ"
     }
    },
    "choices": null,
    "guest": {
     "segment": "day-visitor",
     "size": [
      1,
      1
     ],
     "nights": 0
    },
    "announceTh": "พรุ่งนี้นักเขียนท่องเที่ยวจะแวะมาแช่ออนเซ็น"
   },
   {
    "id": "inspector",
    "nameTh": "ผู้ตรวจความสะอาด",
    "kind": "visit",
    "minReputation": 10,
    "minDay": 5,
    "seasons": [],
    "weight": 10,
    "cooldownDays": 10,
    "leadDays": 1,
    "durationDays": 1,
    "requires": [],
    "modifiers": {},
    "judge": {
     "metric": "lowestCleanliness",
     "at": "14:00"
    },
    "outcomes": {
     "good": {
      "min": 80,
      "reputation": 1,
      "cash": 0,
      "textTh": "ผ่านการตรวจ ได้ป้ายสะอาดดีเยี่ยม"
     },
     "bad": {
      "below": 50,
      "reputation": -1,
      "cash": -500,
      "textTh": "ไม่ผ่านการตรวจ ต้องจ่ายค่าปรับ"
     }
    },
    "choices": null,
    "announceTh": "พรุ่งนี้บ่ายสองจะมีผู้ตรวจความสะอาด"
   },
   {
    "id": "tour-group",
    "nameTh": "ทัวร์กลุ่มใหญ่",
    "kind": "visit",
    "minReputation": 15,
    "minDay": 5,
    "seasons": [],
    "weight": 10,
    "cooldownDays": 10,
    "leadDays": 1,
    "durationDays": 1,
    "requires": [
     "onsen"
    ],
    "modifiers": {
     "extraDayGuests": 5
    },
    "judge": {
     "metric": "dayAverageSatisfaction",
     "at": "end"
    },
    "outcomes": {
     "good": {
      "min": 74,
      "reputation": 1,
      "cash": 0,
      "textTh": "หัวหน้าทัวร์จะพากลุ่มใหม่มาอีก"
     },
     "bad": {
      "below": 68,
      "reputation": -1,
      "cash": 0,
      "textTh": "ลูกทัวร์บ่นว่ารอนาน"
     }
    },
    "choices": null,
    "arrivalHours": [
     10,
     12
    ],
    "announceTh": "พรุ่งนี้สายๆ มีทัวร์มาลง 5 ตัว"
   },
   {
    "id": "magazine",
    "nameTh": "นิตยสารลงภาพร้าน",
    "kind": "visit",
    "minReputation": 20,
    "minDay": 5,
    "seasons": [],
    "weight": 7,
    "cooldownDays": 14,
    "leadDays": 1,
    "durationDays": 3,
    "requires": [],
    "modifiers": {
     "overnightDemand": 1.25
    },
    "judge": null,
    "outcomes": null,
    "choices": null,
    "announceTh": "นิตยสารลงภาพร้านเรา แขกอยากมาพักมากขึ้น 3 วัน"
   },
   {
    "id": "festival-sakura",
    "nameTh": "เทศกาลชมซากุระ",
    "kind": "festival",
    "minReputation": 0,
    "minDay": 5,
    "seasons": [
     "spring"
    ],
    "weight": 40,
    "cooldownDays": 28,
    "leadDays": 2,
    "durationDays": 2,
    "requires": [],
    "modifiers": {
     "dayDemand": 1.4,
     "overnightDemand": 1.2
    },
    "judge": {
     "metric": "dayAverageSatisfaction",
     "at": "end"
    },
    "outcomes": {
     "good": {
      "min": 75,
      "reputation": 1,
      "cash": 0,
      "textTh": "เทศกาลสนุกมาก แขกพูดถึงร้านกันทั้งเมือง"
     },
     "bad": {
      "below": 68,
      "reputation": -0.5,
      "cash": 0,
      "textTh": "แขกเทศกาลบ่นว่าดูแลไม่ทั่วถึง"
     }
    },
    "choices": null,
    "boostActivity": {
     "rooms": [
      "courtyard",
      "yukata-rental"
     ],
     "multiplier": 1.3
    },
    "announceTh": "อีกสองวันจะถึงเทศกาลชมซากุระ แขกจะเยอะกว่าปกติ"
   },
   {
    "id": "festival-fireworks",
    "nameTh": "คืนดอกไม้ไฟ",
    "kind": "festival",
    "minReputation": 0,
    "minDay": 5,
    "seasons": [
     "summer"
    ],
    "weight": 40,
    "cooldownDays": 28,
    "leadDays": 2,
    "durationDays": 2,
    "requires": [],
    "modifiers": {
     "dayDemand": 1.4,
     "overnightDemand": 1.2
    },
    "judge": {
     "metric": "dayAverageSatisfaction",
     "at": "end"
    },
    "outcomes": {
     "good": {
      "min": 75,
      "reputation": 1,
      "cash": 0,
      "textTh": "เทศกาลสนุกมาก แขกพูดถึงร้านกันทั้งเมือง"
     },
     "bad": {
      "below": 68,
      "reputation": -0.5,
      "cash": 0,
      "textTh": "แขกเทศกาลบ่นว่าดูแลไม่ทั่วถึง"
     }
    },
    "choices": null,
    "boostActivity": {
     "rooms": [
      "yukata-rental",
      "souvenir-shop"
     ],
     "multiplier": 1.3
    },
    "announceTh": "อีกสองวันจะมีดอกไม้ไฟ แขกจะเยอะกว่าปกติ"
   },
   {
    "id": "festival-harvest",
    "nameTh": "เทศกาลเก็บเกี่ยว",
    "kind": "festival",
    "minReputation": 0,
    "minDay": 5,
    "seasons": [
     "autumn"
    ],
    "weight": 40,
    "cooldownDays": 28,
    "leadDays": 2,
    "durationDays": 2,
    "requires": [],
    "modifiers": {
     "dayDemand": 1.4,
     "overnightDemand": 1.2
    },
    "judge": {
     "metric": "dayAverageSatisfaction",
     "at": "end"
    },
    "outcomes": {
     "good": {
      "min": 75,
      "reputation": 1,
      "cash": 0,
      "textTh": "เทศกาลสนุกมาก แขกพูดถึงร้านกันทั้งเมือง"
     },
     "bad": {
      "below": 68,
      "reputation": -0.5,
      "cash": 0,
      "textTh": "แขกเทศกาลบ่นว่าดูแลไม่ทั่วถึง"
     }
    },
    "choices": null,
    "boostActivity": {
     "rooms": [
      "tea-room",
      "souvenir-shop"
     ],
     "multiplier": 1.3
    },
    "announceTh": "อีกสองวันจะถึงเทศกาลเก็บเกี่ยว แขกจะเยอะกว่าปกติ"
   },
   {
    "id": "festival-snow-lantern",
    "nameTh": "เทศกาลโคมหิมะ",
    "kind": "festival",
    "minReputation": 0,
    "minDay": 5,
    "seasons": [
     "winter"
    ],
    "weight": 40,
    "cooldownDays": 28,
    "leadDays": 2,
    "durationDays": 2,
    "requires": [],
    "modifiers": {
     "dayDemand": 1.4,
     "overnightDemand": 1.2
    },
    "judge": {
     "metric": "dayAverageSatisfaction",
     "at": "end"
    },
    "outcomes": {
     "good": {
      "min": 75,
      "reputation": 1,
      "cash": 0,
      "textTh": "เทศกาลสนุกมาก แขกพูดถึงร้านกันทั้งเมือง"
     },
     "bad": {
      "below": 68,
      "reputation": -0.5,
      "cash": 0,
      "textTh": "แขกเทศกาลบ่นว่าดูแลไม่ทั่วถึง"
     }
    },
    "choices": null,
    "boostActivity": {
     "rooms": [
      "tea-room",
      "massage"
     ],
     "multiplier": 1.3
    },
    "announceTh": "อีกสองวันจะถึงเทศกาลโคมหิมะ แขกจะเยอะกว่าปกติ"
   },
   {
    "id": "heavy-rain",
    "nameTh": "ฝนตกหนัก",
    "kind": "trouble",
    "minReputation": 0,
    "minDay": 5,
    "seasons": [
     "spring",
     "summer",
     "autumn"
    ],
    "weight": 7,
    "cooldownDays": 10,
    "leadDays": 1,
    "durationDays": 1,
    "requires": [],
    "modifiers": {
     "dayDemand": 0.65
    },
    "judge": null,
    "outcomes": null,
    "choices": null,
    "boostActivity": {
     "rooms": [
      "tea-room",
      "massage"
     ],
     "multiplier": 1.3
    },
    "announceTh": "พรุ่งนี้ฝนตกหนัก แขกไปกลับจะน้อยลง"
   },
   {
    "id": "ingredient-surge",
    "nameTh": "วัตถุดิบขึ้นราคา",
    "kind": "supply",
    "minReputation": 0,
    "minDay": 5,
    "seasons": [],
    "weight": 7,
    "cooldownDays": 10,
    "leadDays": 1,
    "durationDays": 2,
    "requires": [],
    "modifiers": {
     "ingredientCost": 1.3
    },
    "judge": null,
    "outcomes": null,
    "choices": null,
    "announceTh": "พรุ่งนี้วัตถุดิบขึ้นราคา 30% สองวัน"
   },
   {
    "id": "fresh-catch",
    "nameTh": "ของสดราคาดี",
    "kind": "supply",
    "minReputation": 0,
    "minDay": 5,
    "seasons": [],
    "weight": 7,
    "cooldownDays": 10,
    "leadDays": 1,
    "durationDays": 2,
    "requires": [],
    "modifiers": {
     "ingredientCost": 0.7
    },
    "judge": null,
    "outcomes": null,
    "choices": null,
    "announceTh": "ชาวประมงได้ของเยอะ พรุ่งนี้วัตถุดิบลดราคา 30% สองวัน"
   },
   {
    "id": "boiler-trouble",
    "nameTh": "เครื่องต้มน้ำขัดข้อง",
    "kind": "trouble",
    "minReputation": 10,
    "minDay": 8,
    "seasons": [],
    "weight": 6,
    "cooldownDays": 10,
    "leadDays": 0,
    "durationDays": 1,
    "requires": [
     "onsen"
    ],
    "modifiers": {
     "onsenCapacity": 0.5
    },
    "judge": null,
    "outcomes": null,
    "choices": {
     "answerBy": "10:00",
     "default": "wait",
     "options": [
      {
       "id": "fix",
       "labelTh": "เรียกช่างด่วน",
       "cash": -800,
       "reputation": 0,
       "removesModifiers": true
      },
      {
       "id": "wait",
       "labelTh": "รอซ่อมตามคิว",
       "cash": 0,
       "reputation": 0,
       "removesModifiers": false
      }
     ]
    },
    "announceTh": "น้ำร้อนไม่พอ วันนี้บ่อรับแขกได้ครึ่งเดียว"
   },
   {
    "id": "lost-item",
    "nameTh": "แขกทำของหาย",
    "kind": "staff",
    "minReputation": 10,
    "minDay": 5,
    "seasons": [],
    "weight": 7,
    "cooldownDays": 10,
    "leadDays": 0,
    "durationDays": 1,
    "requires": [],
    "modifiers": {},
    "judge": null,
    "outcomes": null,
    "choices": {
     "answerBy": "12:00",
     "default": "apologise",
     "options": [
      {
       "id": "search",
       "labelTh": "ให้พนักงานช่วยหา",
       "cash": 0,
       "reputation": 0.5,
       "staffAwayMinutes": 120
      },
      {
       "id": "compensate",
       "labelTh": "ชดใช้ให้แขก",
       "cash": -400,
       "reputation": 0.5
      },
      {
       "id": "apologise",
       "labelTh": "ขอโทษแขก",
       "cash": 0,
       "reputation": -0.3
      }
     ]
    },
    "announceTh": "แขกบอกว่าลืมของไว้ที่ร้าน จะช่วยอย่างไร"
   },
   {
    "id": "staff-birthday",
    "nameTh": "วันเกิดพนักงาน",
    "kind": "staff",
    "minReputation": 0,
    "minDay": 5,
    "seasons": [],
    "weight": 7,
    "cooldownDays": 10,
    "leadDays": 0,
    "durationDays": 1,
    "requires": [],
    "modifiers": {},
    "judge": null,
    "outcomes": null,
    "choices": {
     "answerBy": "18:00",
     "default": "greet",
     "options": [
      {
       "id": "party",
       "labelTh": "จัดงานเลี้ยงเล็กๆ",
       "cash": -300,
       "reputation": 0,
       "staffMood": 8
      },
      {
       "id": "greet",
       "labelTh": "อวยพร",
       "cash": 0,
       "reputation": 0,
       "staffMood": 1
      }
     ]
    },
    "announceTh": "วันนี้วันเกิด{name} จะฉลองอย่างไร"
   }
  ],
  "goals": [
   {
    "reputation": 20,
    "targetDay": [
     12,
     24
    ],
    "rewardCash": 2000
   },
   {
    "reputation": 40,
    "targetDay": [
     35,
     60
    ],
    "rewardCash": 4000
   },
   {
    "reputation": 60,
    "targetDay": [
     50,
     90
    ],
    "rewardCash": 6000
   },
   {
    "reputation": 80,
    "targetDay": [
     90,
     150
    ],
    "rewardCash": 8000
   },
   {
    "reputation": 90,
    "targetDay": null,
    "rewardCash": 12000
   }
  ]
 }
};
