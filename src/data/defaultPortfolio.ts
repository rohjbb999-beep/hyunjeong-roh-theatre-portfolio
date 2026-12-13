import { PortfolioData } from '../types/portfolio';

export const DEFAULT_PORTFOLIO: PortfolioData = {
  name: 'Hyunjeong Roh',
  discipline: 'Stage Director & Theatre Maker',
  location: 'Denver, CO / South Korea',
  slideshowImages: [
    '/src/assets/images/work_celestial_stage_1796943733534.jpg',
    '/src/assets/images/work_ensemble_chorus_1796943733585.jpg',
    '/src/assets/images/work_butoh_sculpture_1796943734879.jpg',
    '/src/assets/images/work_intimate_monologue_1796943734275.jpg',
    '/src/assets/images/work_rehearsal_reading_1796943735679.jpg'
  ],
  portraitUrl: '/src/assets/images/director_portrait_1796943733427.jpg',
  portraitZoom: 1,
  portraitPosX: 50,
  portraitPosY: 50,
  portraitFit: 'cover',
  bioLead:
    'Roh is a Korean director and theatre maker who creates work that gives people a place to sit together with questions they usually carry alone.',
  bioParagraphs: [
    'Her artistic practice moves fluidly across directing, ensemble devising, scenic design, and physical performance. Completing her B.A. in Theatre and Psychology with Distinction in Directing at the University of Denver, she examines how spatial architecture, movement vocabulary, and cultural memory shape live theatrical presence.',
    'Drawing from Viewpoints, Suzuki Method, and East-West storytelling traditions, her credits span Caryl Churchill’s *What If If Only*, devised ensemble works such as *Shim-Cheong* and *It’s Coming*, and Korea National Theatre Festival productions including *Seven Buttons* and *A Mountain Becomes a Killer Whale at Night*.',
    'Across every rehearsal room, she approaches directing as a collaborative act of visual and rhythmic composition—listening closely to how actors, objects, light, and silence hold a shared room with an audience.'
  ],
  showUpcoming: false,
  upcomingHeading: 'UPCOMING',
  upcomingText: '',
  contactEmail: 'rohjbb999@gmail.com',
  contactPhone: import.meta.env.MODE === 'pages' ? '' : '+1 (303)-257-2980',
  contactLocation: 'Denver, CO / South Korea',
  showPublicContactInfo: false,
  showResumeYears: false,
  websiteNote:
    'Thank you for visiting. Please feel free to reach out with any questions, collaboration ideas, or simply a hello. I’d be glad to hear from you and look forward to connecting.',
  directingCredits: [
    {
      id: 'dir-1',
      production: 'What If If Only',
      playwright: 'by Caryl Churchill',
      role: 'Director',
      company: 'University of Denver',
      year: '2026'
    }
  ],
  assistantCredits: [
    {
      id: 'asst-1',
      production: 'Everybody',
      playwright: 'by Branden Jacobs-Jenkins',
      role: 'Assistant Director & Dramaturg',
      director: 'dir. Gregory Ungar',
      company: 'University of Denver',
      year: '2025'
    },
    {
      id: 'asst-2',
      production: 'The Moors',
      playwright: 'by Jen Silverman',
      role: 'Assistant Director',
      director: 'dir. Anne Penner',
      company: 'University of Denver',
      year: '2025'
    },
    {
      id: 'asst-3',
      production: "Where's the Little Prince?*",
      playwright: 'by Seungyou Ko',
      role: 'Associate Director &\nArt Director',
      director: 'dir. Seungyou Ko',
      company: 'Art Space 52, South Korea',
      year: '2023'
    },
    {
      id: 'asst-4',
      production: 'The Untact-age Invites*',
      playwright: 'by Daeyoung Hyeon',
      role: 'Assistant Director',
      director: 'dir. Seokmin Nam',
      company: 'Jeju Small Theatre Festival, South Korea',
      year: '2022'
    },
    {
      id: 'asst-5',
      production: 'Boys and Girls: From This Place to... Well – Somewhere*',
      playwright: 'by Seokmin Nam',
      role: 'Assistant Director',
      director: 'dir. Seokmin Nam',
      company: 'Art Space 52, South Korea',
      year: '2021'
    }
  ],
  devisedCredits: [
    {
      id: 'dev-1',
      production: "It's Coming",
      role: 'Creator & Director',
      company: 'University of Denver',
      year: '2025'
    },
    {
      id: 'dev-2',
      production: 'Lie 101',
      role: 'Creator, Director,\nChoreographer & Performer',
      company: 'Branksome Hall Asia, South Korea',
      year: '2017'
    },
    {
      id: 'dev-3',
      production: 'Blindness',
      role: 'Creator, Director,\nCo-Choreographer & Performer',
      company: 'Branksome Hall Asia, South Korea',
      year: '2016'
    },
    {
      id: 'dev-4',
      production: 'Express Yourselves',
      role: 'Co-Creator, Co-Director,\nCo-Writer & Performer',
      company: 'Branksome Hall Asia, South Korea',
      year: '2016'
    },
    {
      id: 'dev-5',
      production: 'Shim-Cheong (심청)',
      role: 'Creator, Director,\nCo-Choreographer & Performer',
      company: 'Branksome Hall Asia, South Korea',
      year: '2015'
    }
  ],
  otherTheatreCredits: [
    {
      id: 'oth-1',
      production: 'Mountain Becomes a Killer Whale at Night*',
      playwright: 'by Seohae Hong',
      role: 'Art Director',
      director: 'dir. Seohae Hong',
      company: 'Korea National Theatre Festival (2023)',
      year: '2023'
    },
    {
      id: 'oth-2',
      production: 'Seven Buttons*',
      playwright: 'by Hyeokjun Jeon',
      role: 'Scenic Designer',
      director: 'dir. Hyeokjun Jeon',
      company: 'Korea National Theatre Festival (2021)',
      year: '2021'
    },
    {
      id: 'oth-3',
      production: 'Gosari-Yukgaejang* (고사리육개장)',
      playwright: 'by Hyeokjun Jeon',
      role: 'Lighting Designer &\nBoard Operator',
      director: 'dir. Hyeokjun Jeon',
      company: 'Art Space 52, South Korea',
      year: '2021'
    },
    {
      id: 'oth-4',
      production: 'The Last Five Years',
      playwright: 'by Jason Robert Brown',
      role: 'Scenic Designer',
      director: 'dir. Luke Sewpersaud',
      company: 'University of Denver',
      year: '2025'
    },
    {
      id: 'oth-5',
      production: 'Letters Home*',
      playwright: 'by Gabe Legg',
      role: 'Scenic Designer',
      director: 'dir. Cooper Atchison',
      company: 'University of Denver',
      year: '2025'
    },
    {
      id: 'oth-6',
      production: 'Replace*',
      role: 'Playwright',
      company: 'Original 15-Minute Play',
      year: '2019'
    },
    {
      id: 'oth-7',
      production: 'Incarceration*',
      playwright: 'by Hyeokjun Jeon',
      role: 'Actor — Seonbi (선비)',
      director: 'dir. Hyeokjun Jeon',
      company: 'Art Space 52, South Korea',
      year: '2021'
    },
    {
      id: 'oth-8',
      production: 'Treatment*',
      playwright: 'by Sumin Kim',
      role: 'Actor — Chawon (차원)',
      director: 'dir. Sumin Kim',
      company: 'Art Space 52, South Korea',
      year: '2021'
    }
  ],
  education: [
    {
      id: 'edu-1',
      degree: 'B.A. in Theatre and Psychology',
      institution: 'University of Denver',
      location: 'Denver, CO',
      year: '2026',
      details: 'Theatre Distinction in Directing'
    }
  ],
  training: [
    {
      id: 'trn-1',
      program: 'Actor Movement Workshop',
      instructor: 'Charlie Oates'
    },
    {
      id: 'trn-2',
      program: 'DU Theatre Technical Internship',
      instructor: 'Steven McDonald (Supervisor)\nScenic Carpentry & Painting'
    },
    {
      id: 'trn-3',
      program: 'SAFD Unarmed Stage Combat',
      instructor: 'Geoffrey Kent, Passed with Recommendation'
    },
    {
      id: 'trn-4',
      program: 'Viewpoints',
      instructor: 'Anne Penner'
    },
    {
      id: 'trn-5',
      program: 'Larval Mask Workshop',
      instructor: 'Alfie Boyd'
    },
    {
      id: 'trn-6',
      program: 'Suzuki Method',
      instructor: 'Paula Mor'
    }
  ],
  skills: [
    'Korean & English (fluent)',
    'Ensemble Devising',
    'Physical Theatre',
    'Scenic Carpentry & Painting',
    'Costume Construction',
    'Light Hang & Focus',
    'SketchUp',
    'QLab',
    'SCS',
    'ETC Ion',
    'Allen & Heath Sound Consoles',
    'GarageBand'
  ],
  works: [
    {
      id: 'work-1',
      title: 'What If If Only',
      playwright: 'Caryl Churchill',
      role: 'Director',
      director: '',
      category: 'Directing',
      venue: 'University of Denver',
      location: 'Denver, CO',
      year: '2026',
      imageUrl: '/src/assets/images/work_celestial_stage_1796943733534.jpg',
      galleryImages: [
        '/src/assets/images/work_celestial_stage_1796943733534.jpg',
        '/src/assets/images/work_intimate_monologue_1796943734275.jpg'
      ],
      photoCredit: '',
      credits: [],
      productionTeamCredits: [
        'Playwright: Caryl Churchill',
        'Director: Hyunjeong Roh',
        'Venue: University of Denver'
      ],
      castCredits: [],
      videoUrl: '',
      attachments: []
    },
    {
      id: 'work-2',
      title: "It's Coming",
      playwright: 'Original Devised Ensemble Work',
      role: 'Creator & Director',
      director: '',
      category: 'Devised',
      venue: 'University of Denver',
      location: 'Denver, CO',
      year: '2025',
      imageUrl: '/src/assets/images/work_ensemble_chorus_1796943733585.jpg',
      galleryImages: [
        '/src/assets/images/work_ensemble_chorus_1796943733585.jpg',
        '/src/assets/images/work_butoh_sculpture_1796943734879.jpg'
      ],
      photoCredit: '',
      credits: [],
      productionTeamCredits: [
        'Creator & Director: Hyunjeong Roh',
        'Venue: University of Denver'
      ],
      castCredits: [],
      videoUrl: '',
      attachments: []
    },
    {
      id: 'work-3',
      title: 'Everybody',
      playwright: 'Branden Jacobs-Jenkins',
      role: 'Assistant Director & Dramaturg',
      director: 'dir. Gregory Ungar',
      category: 'Directing',
      venue: 'University of Denver',
      location: 'Denver, CO',
      year: '2025',
      imageUrl: '/src/assets/images/work_rehearsal_reading_1796943735679.jpg',
      galleryImages: ['/src/assets/images/work_rehearsal_reading_1796943735679.jpg'],
      photoCredit: '',
      credits: [],
      productionTeamCredits: [
        'Playwright: Branden Jacobs-Jenkins',
        'Director: Gregory Ungar',
        'Assistant Director & Dramaturg: Hyunjeong Roh'
      ],
      castCredits: [],
      videoUrl: '',
      attachments: []
    },
    {
      id: 'work-4',
      title: 'Shim-Cheong (심청)',
      playwright: 'Inspired by Pina Bausch & Korean Folktale',
      role: 'Creator, Director, Co-Choreographer & Performer',
      director: '',
      category: 'Devised',
      venue: 'Branksome Hall Asia',
      location: 'Jeju, South Korea',
      year: '2015',
      imageUrl: '/src/assets/images/work_butoh_sculpture_1796943734879.jpg',
      galleryImages: ['/src/assets/images/work_butoh_sculpture_1796943734879.jpg'],
      photoCredit: '',
      credits: [],
      productionTeamCredits: [
        'Creator & Director: Hyunjeong Roh',
        'Co-Choreographer: Hyunjeong Roh',
        'Venue: Branksome Hall Asia'
      ],
      castCredits: [],
      videoUrl: '',
      attachments: []
    },
    {
      id: 'work-5',
      title: 'Lie 101',
      playwright: 'Devised Solo Performance',
      role: 'Creator, Director, Choreographer & Performer',
      director: '',
      category: 'Devised',
      venue: 'Branksome Hall Asia',
      location: 'Jeju, South Korea',
      year: '2017',
      imageUrl: '/src/assets/images/work_intimate_monologue_1796943734275.jpg',
      galleryImages: ['/src/assets/images/work_intimate_monologue_1796943734275.jpg'],
      photoCredit: '',
      credits: [],
      productionTeamCredits: [
        'Creator & Director: Hyunjeong Roh',
        'Choreographer & Designer: Hyunjeong Roh'
      ],
      castCredits: ['Solo Performer — Hyunjeong Roh'],
      videoUrl: '',
      attachments: []
    },
    {
      id: 'work-6',
      title: 'Mountain Becomes a Killer Whale at Night',
      playwright: 'Seohae Hong',
      role: 'Art Director (미술감독)',
      director: 'dir. Seohae Hong',
      category: 'Additional',
      venue: 'Korea National Theatre Festival',
      location: 'South Korea',
      year: '2023',
      galleryImages: [],
      photoCredit: '',
      isArchivalPlate: true,
      credits: [],
      productionTeamCredits: [
        'Playwright & Director: Seohae Hong',
        'Art Director: Hyunjeong Roh',
        'Festival: Korea National Theatre Festival'
      ],
      castCredits: [],
      videoUrl: '',
      attachments: []
    }
  ]
};
