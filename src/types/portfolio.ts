export type PageId = 'home' | 'bio' | 'works' | 'resume' | 'contact';

export type WorkCategory = 'Directing' | 'Devised' | 'Additional';

export interface WorkAttachment {
  id: string;
  name: string;
  url: string;
  sizeLabel?: string;
}

export interface WorkPressLink {
  id: string;
  label: string;
  url: string;
}

export interface WorkItem {
  id: string;
  title: string;
  playwright: string;
  role: string;
  director?: string;
  category: WorkCategory;
  venue: string;
  location: string;
  year: string;
  imageUrl?: string;
  galleryImages: string[];
  photoCredit?: string;
  isArchivalPlate?: boolean;
  synopsis?: string;
  directorNote?: string;
  credits: string[];
  productionTeamCredits?: string[];
  castCredits?: string[];
  approachNote?: string;
  videoUrl?: string;
  pressLinks?: WorkPressLink[];
  attachments: WorkAttachment[];
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  location: string;
  year: string;
  details?: string;
}

export interface ResumeCredit {
  id: string;
  production: string;
  playwright?: string;
  company: string;
  role: string;
  director?: string;
  year?: string;
}

export interface TrainingItem {
  id: string;
  program: string;
  instructor: string;
}

export type SlideFocalPosition = 'left' | 'center' | 'right';

export interface PortfolioData {
  name: string;
  discipline: string;
  location: string;
  slideshowImages: string[];
  slideshowPositions?: SlideFocalPosition[];
  portraitUrl: string;
  portraitZoom: number;
  portraitPosX: number;
  portraitPosY: number;
  portraitFit: 'cover' | 'contain';
  bioLead: string;
  bioParagraphs: string[];
  showUpcoming: boolean;
  upcomingHeading: string;
  upcomingText: string;
  contactEmail: string;
  contactPhone: string;
  contactLocation: string;
  showPublicContactInfo: boolean;
  showResumeYears?: boolean;
  websiteNote: string;
  directingCredits: ResumeCredit[];
  assistantCredits: ResumeCredit[];
  devisedCredits: ResumeCredit[];
  otherTheatreCredits: ResumeCredit[];
  education: EducationItem[];
  training: TrainingItem[];
  skills: string[];
  resumePdfUrl?: string;
  resumePdfName?: string;
  snapshotVersion?: number;
  _hasUserEdits?: boolean;
  works: WorkItem[];
}
