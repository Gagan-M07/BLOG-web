const seedUsers = [
  {
    name: 'Aisha Rahman',
    email: 'aisha.rahman@wanderworld.dev',
    password: 'Travel1234',
    role: 'admin',
    bio: 'Story editor focused on practical itineraries and local-first travel experiences.',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80'
  },
  {
    name: 'Luca Moretti',
    email: 'luca.moretti@wanderworld.dev',
    password: 'Travel1234',
    bio: 'Mountain guide and route researcher covering Alps and Mediterranean coastlines.',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80'
  },
  {
    name: 'Noah Grant',
    email: 'noah.grant@wanderworld.dev',
    password: 'Travel1234',
    bio: 'Adventure writer documenting desert crossings, night skies, and overland journeys.',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80'
  },
  {
    name: 'Marta Silva',
    email: 'marta.silva@wanderworld.dev',
    password: 'Travel1234',
    bio: 'City storyteller exploring neighborhood culture, music scenes, and local dining.',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=300&q=80'
  },
  {
    name: 'Elena Cruz',
    email: 'elena.cruz@wanderworld.dev',
    password: 'Travel1234',
    bio: 'Food and heritage journalist focused on markets, traditions, and craft communities.',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80'
  },
  {
    name: 'Sofia Tan',
    email: 'sofia.tan@wanderworld.dev',
    password: 'Travel1234',
    bio: 'Remote-work travel specialist designing balanced schedules for long-stay travelers.',
    avatar: 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=300&q=80'
  },
  {
    name: 'Min Ji Park',
    email: 'minji.park@wanderworld.dev',
    password: 'Travel1234',
    bio: 'Weekend city planner sharing efficient neighborhood routes and transit-smart guides.',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80'
  },
  {
    name: 'Diego Morales',
    email: 'diego.morales@wanderworld.dev',
    password: 'Travel1234',
    bio: 'Coastal photographer and travel writer capturing shoreline routes and island culture.',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&q=80'
  }
];

const seedPosts = [
  {
    title: 'Kyoto at Dawn: Market Alleys, Temple Steps, and Slow Tea',
    slug: 'kyoto-dawn-markets-and-temple-trails',
    authorEmail: 'aisha.rahman@wanderworld.dev',
    excerpt: 'A practical 3-day Kyoto route covering Nishiki Market, Fushimi Inari before sunrise, and quiet neighborhood tea houses.',
    category: 'culture',
    tags: ['kyoto', 'japan', 'temple walks', 'food guide'],
    coverImage: 'https://images.unsplash.com/photo-1492571350019-22de08371fd3?auto=format&fit=crop&w=1200&q=80',
    views: 18420,
    likedByEmails: ['luca.moretti@wanderworld.dev', 'marta.silva@wanderworld.dev', 'elena.cruz@wanderworld.dev'],
    createdAt: '2026-02-10T08:15:00.000Z',
    content: `Kyoto rewards early mornings and careful pacing. Start in Nishiki Market before peak crowds and map short tasting stops instead of one long meal break. Move east to temple districts by late morning, then pause midday when tour buses are busiest.

On day two, visit Fushimi Inari just before sunrise and walk beyond the first gate section for quieter paths. In the afternoon, plan one tea house visit and one neighborhood stroll in Gion instead of rushing between districts.

Day three is for balance: one cultural site, one food-focused route, and one flexible hour for spontaneous detours. Use IC cards for smooth transit and keep at least one evening unscheduled for local recommendations.`
  },
  {
    title: 'Dolomites Ridge Days: Hut Hopping and Weather Windows',
    slug: 'dolomites-ridgeline-huts-and-weather-windows',
    authorEmail: 'luca.moretti@wanderworld.dev',
    excerpt: 'A high-altitude itinerary for first-time hut trekkers with gear notes, transport tips, and storm backup plans.',
    category: 'adventure',
    tags: ['italy', 'dolomites', 'hiking', 'mountain huts'],
    coverImage: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80',
    views: 22780,
    likedByEmails: ['aisha.rahman@wanderworld.dev', 'noah.grant@wanderworld.dev', 'sofia.tan@wanderworld.dev', 'diego.morales@wanderworld.dev'],
    createdAt: '2026-02-16T06:40:00.000Z',
    content: `The Dolomites are visually dramatic but weather dependent. Build your plan around short transfer stages and reserve huts early. Keep one weather-flex day near the middle of your route.

Base first in Ortisei, then move through Seceda and Alpe di Siusi with realistic uphill times. Afternoon storms are common in summer, so aim to finish exposed ridge sections before early afternoon.

Pack layers, a waterproof shell, and offline maps. If cloud cover is heavy, switch to valley trails and save high points for clear conditions. The best itineraries here are adaptable, not rigid.`
  },
  {
    title: 'Sao Miguel by Car: Volcanic Lakes, Thermal Pools, and Coastal Roads',
    slug: 'azores-volcanic-coast-road-trip',
    authorEmail: 'noah.grant@wanderworld.dev',
    excerpt: 'An island loop through Sete Cidades, Furnas, and Nordeste with realistic driving times and food stops.',
    category: 'nature',
    tags: ['portugal', 'azores', 'road trip', 'nature'],
    coverImage: 'https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=1200&q=80',
    views: 16130,
    likedByEmails: ['aisha.rahman@wanderworld.dev', 'luca.moretti@wanderworld.dev', 'minji.park@wanderworld.dev'],
    createdAt: '2026-02-20T11:30:00.000Z',
    content: `Sao Miguel is ideal for a week-long loop with moderate driving days. Start with Sete Cidades viewpoints in the morning and leave thermal pools for late afternoon when temperatures drop.

Furnas works best with an overnight stay so you can visit hot springs at quieter times. Nordeste offers scenic roads and fewer crowds, but weather can shift quickly and visibility changes by the hour.

Use local bakeries and roadside cafes for efficient meal stops. Keep your route compact each day and avoid trying to circle the whole island on one schedule.`
  },
  {
    title: 'Lisbon After Sunset: Tram Routes, Fado Rooms, and Viewpoint Walks',
    slug: 'lisbon-night-trams-fado-and-miradouros',
    authorEmail: 'marta.silva@wanderworld.dev',
    excerpt: 'How to experience Lisbon evenings without tourist traps, including local dinner timing and safe late-night transit.',
    category: 'culture',
    tags: ['lisbon', 'portugal', 'night walks', 'music'],
    coverImage: 'https://images.unsplash.com/photo-1513735492246-483525079686?auto=format&fit=crop&w=1200&q=80',
    views: 13980,
    likedByEmails: ['aisha.rahman@wanderworld.dev', 'elena.cruz@wanderworld.dev', 'sofia.tan@wanderworld.dev'],
    createdAt: '2026-02-24T19:10:00.000Z',
    content: `Lisbon evenings feel best when you move slowly between neighborhoods. Begin in Alfama around sunset, then climb to a nearby miradouro before heading to dinner.

Choose smaller fado venues with limited seating and book ahead for weekends. For transit, combine tram rides with short uphill walks rather than relying on one line for every stop.

Late-night return is simple with rideshare backups, but most routes remain walkable and lively in central districts. Keep footwear comfortable because the pavement is beautiful but uneven.`
  },
  {
    title: 'Bali Work-Retreat Blueprint: Productive Mornings, Slow Evenings',
    slug: 'bali-remote-work-retreat-with-balance',
    authorEmail: 'sofia.tan@wanderworld.dev',
    excerpt: 'A realistic month plan for remote workers in Canggu and Ubud with coworking costs and burnout prevention tips.',
    category: 'luxury',
    tags: ['bali', 'remote work', 'wellness', 'indonesia'],
    coverImage: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80',
    views: 20560,
    likedByEmails: ['marta.silva@wanderworld.dev', 'minji.park@wanderworld.dev', 'diego.morales@wanderworld.dev', 'aisha.rahman@wanderworld.dev'],
    createdAt: '2026-03-01T09:05:00.000Z',
    content: `Bali can be highly productive if you set boundaries early. Use morning blocks for focused work and schedule social plans for evenings to avoid context switching all day.

Split your month between one busy base and one quieter recovery base. In Canggu, prioritize short scooter routes to reduce commute fatigue. In Ubud, plan coworking days around rain patterns and traffic peaks.

Your best routine includes one no-screen morning each week, one local class or workshop, and clear finish times. Productivity improves when travel rhythm supports energy, not constant novelty.`
  },
  {
    title: 'Oaxaca Beyond the Center: Markets, Mezcal Routes, and Village Craft',
    slug: 'oaxaca-markets-mezcal-and-mountain-villages',
    authorEmail: 'elena.cruz@wanderworld.dev',
    excerpt: 'A food-first route through local markets, mezcal distilleries, and artisan villages with respectful travel etiquette.',
    category: 'food',
    tags: ['mexico', 'oaxaca', 'street food', 'culture'],
    coverImage: 'https://images.unsplash.com/photo-1518105779142-d975f22f1b0a?auto=format&fit=crop&w=1200&q=80',
    views: 17210,
    likedByEmails: ['aisha.rahman@wanderworld.dev', 'marta.silva@wanderworld.dev', 'diego.morales@wanderworld.dev'],
    createdAt: '2026-03-04T12:50:00.000Z',
    content: `Oaxaca is most rewarding when meals shape your day. Start in neighborhood markets for breakfast and use midday hours for museums or craft workshops.

If visiting mezcal palenques, book with local operators and leave enough transfer time between villages. Short, respectful visits create better conversations and support local businesses more directly.

Evenings are ideal for central plazas and slow dinners. Keep one free day in your plan because many of the best recommendations come from people you meet on day one.`
  },
  {
    title: 'Sicily Coastal Loop: Taormina, Siracusa, and Cliffside Sunsets',
    slug: 'sicily-coastal-loop-small-towns-and-sea-cliffs',
    authorEmail: 'diego.morales@wanderworld.dev',
    excerpt: 'A one-week island circuit with rail options, rental-car caveats, and shoulder-season budget guidance.',
    category: 'beach',
    tags: ['italy', 'sicily', 'coastal road trip', 'mediterranean'],
    coverImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
    views: 19340,
    likedByEmails: ['luca.moretti@wanderworld.dev', 'noah.grant@wanderworld.dev', 'sofia.tan@wanderworld.dev'],
    createdAt: '2026-03-11T10:10:00.000Z',
    content: `Sicily works well as a coastal loop with two-night bases. Use Taormina for east-coast access, then move south toward Siracusa for walkable historic districts and sea viewpoints.

Rail lines cover many routes, but a rental car helps with smaller beaches and hill towns. If driving, plan city parking in advance and avoid entering old-town zones without permits.

Shoulder season offers better value and calmer roads. Keep daily distances short so you have time for waterfront walks, local bakeries, and evening town life.`
  },
  {
    title: 'Petra to Wadi Rum: Desert Routes, Camp Logistics, and Night Skies',
    slug: 'petra-to-wadi-rum-desert-traverse',
    authorEmail: 'noah.grant@wanderworld.dev',
    excerpt: 'A practical Jordan itinerary linking Petra and Wadi Rum with realistic transit plans and climate prep.',
    category: 'history',
    tags: ['jordan', 'petra', 'wadi rum', 'desert travel'],
    coverImage: 'https://images.unsplash.com/photo-1548786811-dd6e453ccca7?auto=format&fit=crop&w=1200&q=80',
    views: 21150,
    likedByEmails: ['aisha.rahman@wanderworld.dev', 'luca.moretti@wanderworld.dev', 'diego.morales@wanderworld.dev', 'elena.cruz@wanderworld.dev'],
    createdAt: '2026-03-14T07:35:00.000Z',
    content: `Jordan rewards simple logistics and early starts. Enter Petra at opening time, focus on two major sites, and save secondary trails for your second day.

Transfer to Wadi Rum by afternoon and choose a camp with clear transport arrangements. Desert temperatures swing quickly, so pack layered clothing and extra water even on short outings.

Night skies are exceptional in low-moon windows. Keep one flexible morning for weather or transport changes, and avoid overloading your route with too many long-distance transfers.`
  }
];

module.exports = {
  seedUsers,
  seedPosts
};
