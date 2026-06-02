import { FormField, FormSchema } from './types'
import { v4 as uuid } from 'uuid'

export type FormTemplate = {
  id: string
  name: string
  description: string
  category: TemplateCategory
  icon: string
  accentColor: string
  estimatedTime: string      // e.g. "2-3 min"
  fieldCount: number
  tags: string[]
  fields: FormField[]
  submitButtonText: string
  successMessage: string
}

export type TemplateCategory =
  | 'hiring'
  | 'engineering'
  | 'research'
  | 'feedback'
  | 'events'
  | 'support'
  | 'onboarding'
  | 'finance'

export const TEMPLATE_CATEGORIES: Record<TemplateCategory, {
  label: string
  icon: string
  color: string
}> = {
  hiring:      { label: 'Hiring',      icon: '💼', color: 'rgba(120,40,200,0.8)' },
  engineering: { label: 'Engineering', icon: '⚙️', color: 'rgba(239,68,68,0.8)'  },
  research:    { label: 'Research',    icon: '🔬', color: 'rgba(6,182,212,0.8)'  },
  feedback:    { label: 'Feedback',    icon: '💬', color: 'rgba(245,158,11,0.8)' },
  events:      { label: 'Events',      icon: '🎟️', color: 'rgba(16,185,129,0.8)' },
  support:     { label: 'Support',     icon: '🎧', color: 'rgba(99,102,241,0.8)' },
  onboarding:  { label: 'Onboarding', icon: '🚀', color: 'rgba(236,72,153,0.8)' },
  finance:     { label: 'Finance',     icon: '💰', color: 'rgba(234,179,8,0.8)'  },
}

export const FORM_TEMPLATES: FormTemplate[] = [

  // ════════════════════════════════════════
  // HIRING TEMPLATES
  // ════════════════════════════════════════

  {
    id: 'job-application-general',
    name: 'Job Application',
    description: 'Full-featured job application form with resume upload, cover letter, experience, and portfolio links.',
    category: 'hiring',
    icon: '💼',
    accentColor: 'rgba(120,40,200,0.8)',
    estimatedTime: '5-8 min',
    fieldCount: 12,
    tags: ['hiring', 'hr', 'recruitment', 'resume'],
    submitButtonText: 'Submit Application',
    successMessage: 'Thank you for applying! We will review your application and get back to you within 5-7 business days.',
    fields: [
      {
        id: uuid(), type: 'short_text', label: 'Full Name',
        placeholder: 'John Doe', required: true,
        helpText: 'Your legal full name as it appears on official documents',
      },
      {
        id: uuid(), type: 'email', label: 'Email Address',
        placeholder: 'john@example.com', required: true,
        helpText: 'We will use this to contact you about your application',
      },
      {
        id: uuid(), type: 'short_text', label: 'Phone Number',
        placeholder: '+1 (555) 000-0000', required: true,
        helpText: 'Include country code',
      },
      {
        id: uuid(), type: 'short_text', label: 'Position Applying For',
        placeholder: 'e.g. Senior Frontend Engineer', required: true,
      },
      {
        id: uuid(), type: 'dropdown', label: 'Years of Experience',
        required: true,
        options: [
          { id: uuid(), label: 'Less than 1 year' },
          { id: uuid(), label: '1-2 years' },
          { id: uuid(), label: '3-5 years' },
          { id: uuid(), label: '5-8 years' },
          { id: uuid(), label: '8-10 years' },
          { id: uuid(), label: '10+ years' },
        ],
      },
      {
        id: uuid(), type: 'dropdown', label: 'Work Type Preference',
        required: true,
        options: [
          { id: uuid(), label: 'Remote only' },
          { id: uuid(), label: 'Hybrid (2-3 days office)' },
          { id: uuid(), label: 'On-site preferred' },
          { id: uuid(), label: 'Flexible / No preference' },
        ],
      },
      {
        id: uuid(), type: 'short_text', label: 'Current Location',
        placeholder: 'City, Country', required: true,
      },
      {
        id: uuid(), type: 'rich_text', label: 'Cover Letter',
        placeholder: 'Tell us why you want to join our team and what makes you a great fit...',
        required: true,
        helpText: 'Minimum 150 words. Be specific about your motivation.',
      },
      {
        id: uuid(), type: 'rich_text', label: 'Relevant Experience',
        placeholder: 'Describe your most relevant work experience for this role...',
        required: true,
        helpText: 'Include company names, roles, and key achievements',
      },
      {
        id: uuid(), type: 'url', label: 'LinkedIn Profile',
        placeholder: 'https://linkedin.com/in/yourprofile',
        required: false,
      },
      {
        id: uuid(), type: 'url', label: 'Portfolio / GitHub / Website',
        placeholder: 'https://yourportfolio.com',
        required: false,
        helpText: 'Share your best work',
      },
      {
        id: uuid(), type: 'pdf_upload', label: 'Resume / CV',
        required: true,
        maxFileSizeMB: 10,
        helpText: 'PDF format only, max 10MB',
      },
      {
        id: uuid(), type: 'dropdown', label: 'How did you hear about us?',
        required: false,
        options: [
          { id: uuid(), label: 'LinkedIn' },
          { id: uuid(), label: 'Twitter / X' },
          { id: uuid(), label: 'Job board' },
          { id: uuid(), label: 'Referral from employee' },
          { id: uuid(), label: 'Company website' },
          { id: uuid(), label: 'Other' },
        ],
      },
      {
        id: uuid(), type: 'confirm', label: 'I confirm that all information provided is accurate and truthful.',
        required: true,
      },
    ],
  },

  {
    id: 'internship-application',
    name: 'Internship Application',
    description: 'Streamlined application form for internship candidates with availability and project interest fields.',
    category: 'hiring',
    icon: '🎓',
    accentColor: 'rgba(99,102,241,0.8)',
    estimatedTime: '4-6 min',
    fieldCount: 10,
    tags: ['internship', 'student', 'hiring'],
    submitButtonText: 'Apply for Internship',
    successMessage: 'Application received! We review internship applications on a rolling basis.',
    fields: [
      {
        id: uuid(), type: 'short_text', label: 'Full Name',
        placeholder: 'Your name', required: true,
      },
      {
        id: uuid(), type: 'email', label: 'Email Address',
        placeholder: 'student@university.edu', required: true,
      },
      {
        id: uuid(), type: 'short_text', label: 'University / College',
        placeholder: 'MIT, Stanford, etc.', required: true,
      },
      {
        id: uuid(), type: 'dropdown', label: 'Current Study Year',
        required: true,
        options: [
          { id: uuid(), label: 'Year 1 / Freshman' },
          { id: uuid(), label: 'Year 2 / Sophomore' },
          { id: uuid(), label: 'Year 3 / Junior' },
          { id: uuid(), label: 'Year 4 / Senior' },
          { id: uuid(), label: 'Graduate / Masters' },
          { id: uuid(), label: 'PhD' },
        ],
      },
      {
        id: uuid(), type: 'short_text', label: 'Field of Study / Major',
        placeholder: 'Computer Science, Design, etc.', required: true,
      },
      {
        id: uuid(), type: 'dropdown', label: 'Internship Duration',
        required: true,
        options: [
          { id: uuid(), label: '1 month' },
          { id: uuid(), label: '2 months' },
          { id: uuid(), label: '3 months' },
          { id: uuid(), label: '4-6 months' },
          { id: uuid(), label: 'Flexible' },
        ],
      },
      {
        id: uuid(), type: 'checkbox', label: 'Areas of Interest',
        required: true,
        options: [
          { id: uuid(), label: 'Frontend Development' },
          { id: uuid(), label: 'Backend Development' },
          { id: uuid(), label: 'Product Design / UX' },
          { id: uuid(), label: 'Data Science / ML' },
          { id: uuid(), label: 'DevOps / Infrastructure' },
          { id: uuid(), label: 'Marketing / Growth' },
          { id: uuid(), label: 'Business / Operations' },
        ],
      },
      {
        id: uuid(), type: 'rich_text', label: 'Why do you want this internship?',
        placeholder: 'Tell us what excites you about this opportunity...', required: true,
      },
      {
        id: uuid(), type: 'url', label: 'GitHub or Portfolio',
        placeholder: 'https://github.com/yourhandle', required: false,
      },
      {
        id: uuid(), type: 'pdf_upload', label: 'Resume / CV',
        required: true, maxFileSizeMB: 5,
      },
    ],
  },

  // ════════════════════════════════════════
  // ENGINEERING TEMPLATES
  // ════════════════════════════════════════

  {
    id: 'bug-report',
    name: 'Bug Report',
    description: 'Detailed bug report form with severity, reproduction steps, screenshots, and environment info.',
    category: 'engineering',
    icon: '🐛',
    accentColor: 'rgba(239,68,68,0.8)',
    estimatedTime: '3-5 min',
    fieldCount: 11,
    tags: ['bugs', 'engineering', 'qa', 'testing', 'issues'],
    submitButtonText: 'Submit Bug Report',
    successMessage: 'Bug report submitted! Our engineering team will investigate and update the issue tracker.',
    fields: [
      {
        id: uuid(), type: 'short_text', label: 'Bug Title',
        placeholder: 'Short, descriptive title (e.g. "Login button unresponsive on mobile Safari")',
        required: true,
        helpText: 'Be specific — a good title helps engineers find duplicates',
      },
      {
        id: uuid(), type: 'dropdown', label: 'Severity',
        required: true,
        options: [
          { id: uuid(), label: '🔴 Critical — App crashes / data loss' },
          { id: uuid(), label: '🟠 High — Major feature broken' },
          { id: uuid(), label: '🟡 Medium — Feature partially broken' },
          { id: uuid(), label: '🟢 Low — Minor visual or UX issue' },
          { id: uuid(), label: '⚪ Trivial — Cosmetic only' },
        ],
      },
      {
        id: uuid(), type: 'dropdown', label: 'Bug Type',
        required: true,
        options: [
          { id: uuid(), label: 'UI / Visual bug' },
          { id: uuid(), label: 'Functionality broken' },
          { id: uuid(), label: 'Performance issue' },
          { id: uuid(), label: 'Security vulnerability' },
          { id: uuid(), label: 'Data / API issue' },
          { id: uuid(), label: 'Crash / Error' },
          { id: uuid(), label: 'Accessibility issue' },
          { id: uuid(), label: 'Other' },
        ],
      },
      {
        id: uuid(), type: 'rich_text', label: 'Steps to Reproduce',
        placeholder: '1. Go to...\n2. Click on...\n3. Observe...',
        required: true,
        helpText: 'Number each step clearly. The more detail the better.',
      },
      {
        id: uuid(), type: 'rich_text', label: 'Expected Behavior',
        placeholder: 'What should have happened?',
        required: true,
      },
      {
        id: uuid(), type: 'rich_text', label: 'Actual Behavior',
        placeholder: 'What actually happened instead?',
        required: true,
      },
      {
        id: uuid(), type: 'dropdown', label: 'How often does this occur?',
        required: true,
        options: [
          { id: uuid(), label: 'Always (100%)' },
          { id: uuid(), label: 'Often (75%)' },
          { id: uuid(), label: 'Sometimes (50%)' },
          { id: uuid(), label: 'Rarely (25%)' },
          { id: uuid(), label: 'Only happened once' },
        ],
      },
      {
        id: uuid(), type: 'checkbox', label: 'Environment',
        required: true,
        options: [
          { id: uuid(), label: 'Chrome' },
          { id: uuid(), label: 'Firefox' },
          { id: uuid(), label: 'Safari' },
          { id: uuid(), label: 'Edge' },
          { id: uuid(), label: 'Mobile (iOS)' },
          { id: uuid(), label: 'Mobile (Android)' },
          { id: uuid(), label: 'Desktop App' },
          { id: uuid(), label: 'API / Backend' },
        ],
      },
      {
        id: uuid(), type: 'short_text', label: 'App Version / Build Number',
        placeholder: 'e.g. v2.4.1 or build #2041', required: false,
      },
      {
        id: uuid(), type: 'screenshot', label: 'Screenshot or Screen Recording',
        required: false,
        helpText: 'Attach a screenshot showing the bug. Blurs sensitive info first.',
        acceptedTypes: ['image/png', 'image/jpg', 'image/jpeg', 'image/gif', 'image/webp'],
      },
      {
        id: uuid(), type: 'short_text', label: 'Your Name or Team (optional)',
        placeholder: 'Anonymous is fine too', required: false,
      },
    ],
  },

  {
    id: 'feature-request',
    name: 'Feature Request',
    description: 'Structured feature request with problem statement, proposed solution, and priority voting.',
    category: 'engineering',
    icon: '💡',
    accentColor: 'rgba(245,158,11,0.8)',
    estimatedTime: '3-4 min',
    fieldCount: 9,
    tags: ['product', 'features', 'roadmap', 'ideas'],
    submitButtonText: 'Submit Feature Request',
    successMessage: 'Thanks for the idea! Feature requests are reviewed weekly by our product team.',
    fields: [
      {
        id: uuid(), type: 'short_text', label: 'Feature Name',
        placeholder: 'Give your feature idea a name', required: true,
      },
      {
        id: uuid(), type: 'dropdown', label: 'Feature Category',
        required: true,
        options: [
          { id: uuid(), label: 'Core functionality' },
          { id: uuid(), label: 'UI / UX improvement' },
          { id: uuid(), label: 'Performance' },
          { id: uuid(), label: 'Integration / API' },
          { id: uuid(), label: 'Mobile experience' },
          { id: uuid(), label: 'Accessibility' },
          { id: uuid(), label: 'Security' },
          { id: uuid(), label: 'Other' },
        ],
      },
      {
        id: uuid(), type: 'rich_text', label: 'Problem Statement',
        placeholder: 'What problem does this feature solve? What is the current pain point?',
        required: true,
        helpText: 'Focus on the problem, not the solution',
      },
      {
        id: uuid(), type: 'rich_text', label: 'Proposed Solution',
        placeholder: 'How do you imagine this feature working?',
        required: true,
      },
      {
        id: uuid(), type: 'rich_text', label: 'Who would benefit?',
        placeholder: 'Describe the users or teams who would use this feature most',
        required: false,
      },
      {
        id: uuid(), type: 'star_rating', label: 'How important is this to you?',
        required: true, maxRating: 5,
        helpText: '1 = Nice to have, 5 = Blocking my workflow',
      },
      {
        id: uuid(), type: 'dropdown', label: 'How urgently do you need this?',
        required: false,
        options: [
          { id: uuid(), label: 'Immediately — blocking work' },
          { id: uuid(), label: 'Within this quarter' },
          { id: uuid(), label: 'This year is fine' },
          { id: uuid(), label: 'No rush — future improvement' },
        ],
      },
      {
        id: uuid(), type: 'screenshot', label: 'Mockup or Reference Screenshot',
        required: false,
        helpText: 'Optional: attach a sketch, wireframe, or reference',
      },
      {
        id: uuid(), type: 'email', label: 'Your Email (to follow up)',
        placeholder: 'your@email.com', required: false,
        helpText: 'We will notify you when this feature is shipped',
      },
    ],
  },

  {
    id: 'security-vulnerability',
    name: 'Security Vulnerability Report',
    description: 'Responsible disclosure form for reporting security vulnerabilities with CVSS scoring.',
    category: 'engineering',
    icon: '🔒',
    accentColor: 'rgba(239,68,68,0.9)',
    estimatedTime: '5-10 min',
    fieldCount: 10,
    tags: ['security', 'vulnerability', 'disclosure', 'cvss'],
    submitButtonText: 'Submit Security Report',
    successMessage: 'Security report received. Our security team will respond within 24 hours. Thank you for responsible disclosure.',
    fields: [
      {
        id: uuid(), type: 'short_text', label: 'Vulnerability Title',
        placeholder: 'e.g. SQL Injection in user search endpoint',
        required: true,
      },
      {
        id: uuid(), type: 'dropdown', label: 'Vulnerability Type (OWASP)',
        required: true,
        options: [
          { id: uuid(), label: 'A01 - Broken Access Control' },
          { id: uuid(), label: 'A02 - Cryptographic Failures' },
          { id: uuid(), label: 'A03 - Injection (SQL, XSS, etc.)' },
          { id: uuid(), label: 'A04 - Insecure Design' },
          { id: uuid(), label: 'A05 - Security Misconfiguration' },
          { id: uuid(), label: 'A06 - Vulnerable Components' },
          { id: uuid(), label: 'A07 - Auth Failures' },
          { id: uuid(), label: 'A08 - Data Integrity Failures' },
          { id: uuid(), label: 'A09 - Logging Failures' },
          { id: uuid(), label: 'A10 - SSRF' },
          { id: uuid(), label: 'Other' },
        ],
      },
      {
        id: uuid(), type: 'dropdown', label: 'Severity (CVSS)',
        required: true,
        options: [
          { id: uuid(), label: 'Critical (9.0-10.0)' },
          { id: uuid(), label: 'High (7.0-8.9)' },
          { id: uuid(), label: 'Medium (4.0-6.9)' },
          { id: uuid(), label: 'Low (0.1-3.9)' },
          { id: uuid(), label: 'Informational' },
        ],
      },
      {
        id: uuid(), type: 'short_text', label: 'Affected URL / Endpoint',
        placeholder: 'https://app.example.com/api/users/search',
        required: true,
      },
      {
        id: uuid(), type: 'rich_text', label: 'Vulnerability Description',
        placeholder: 'Detailed technical description of the vulnerability...',
        required: true,
      },
      {
        id: uuid(), type: 'rich_text', label: 'Steps to Reproduce / Proof of Concept',
        placeholder: 'Step by step instructions to reproduce...',
        required: true,
      },
      {
        id: uuid(), type: 'rich_text', label: 'Potential Impact',
        placeholder: 'What data or systems could be compromised?',
        required: true,
      },
      {
        id: uuid(), type: 'rich_text', label: 'Suggested Mitigation',
        placeholder: 'How do you recommend fixing this?',
        required: false,
      },
      {
        id: uuid(), type: 'screenshot', label: 'Evidence / Screenshot',
        required: false,
        helpText: 'Attach proof of concept screenshot. Remove sensitive data.',
      },
      {
        id: uuid(), type: 'email', label: 'Your Contact Email',
        placeholder: 'researcher@email.com', required: false,
        helpText: 'For follow-up and responsible disclosure credit',
      },
    ],
  },

  // ════════════════════════════════════════
  // FEEDBACK TEMPLATES
  // ════════════════════════════════════════

  {
    id: 'product-feedback',
    name: 'Product Feedback',
    description: 'General product feedback with NPS score, feature ratings, and open-ended suggestions.',
    category: 'feedback',
    icon: '⭐',
    accentColor: 'rgba(245,158,11,0.8)',
    estimatedTime: '2-3 min',
    fieldCount: 7,
    tags: ['nps', 'feedback', 'product', 'satisfaction'],
    submitButtonText: 'Send Feedback',
    successMessage: 'Thank you for your feedback! It directly shapes our product roadmap.',
    fields: [
      {
        id: uuid(), type: 'star_rating', label: 'Overall satisfaction with the product',
        required: true, maxRating: 10,
        helpText: '1 = Very dissatisfied, 10 = Extremely satisfied',
      },
      {
        id: uuid(), type: 'star_rating', label: 'How likely are you to recommend us to a friend?',
        required: true, maxRating: 10,
        helpText: 'Net Promoter Score (NPS)',
      },
      {
        id: uuid(), type: 'checkbox', label: 'Which features do you use most?',
        required: false,
        options: [
          { id: uuid(), label: 'Form builder' },
          { id: uuid(), label: 'Analytics dashboard' },
          { id: uuid(), label: 'File uploads' },
          { id: uuid(), label: 'Admin panel' },
          { id: uuid(), label: 'Data export' },
          { id: uuid(), label: 'Team collaboration' },
        ],
      },
      {
        id: uuid(), type: 'rich_text', label: 'What do you love most about the product?',
        placeholder: 'Tell us what is working well...',
        required: false,
      },
      {
        id: uuid(), type: 'rich_text', label: 'What could be improved?',
        placeholder: 'Your most honest feedback helps us improve...',
        required: false,
      },
      {
        id: uuid(), type: 'rich_text', label: 'Any features you wish we had?',
        placeholder: 'Dream features welcome!',
        required: false,
      },
      {
        id: uuid(), type: 'dropdown', label: 'How would you describe yourself?',
        required: false,
        options: [
          { id: uuid(), label: 'Individual developer' },
          { id: uuid(), label: 'Startup team (1-10)' },
          { id: uuid(), label: 'Small business (10-50)' },
          { id: uuid(), label: 'Mid-size company (50-200)' },
          { id: uuid(), label: 'Enterprise (200+)' },
          { id: uuid(), label: 'Student / Hobbyist' },
        ],
      },
    ],
  },

  {
    id: 'customer-support',
    name: 'Customer Support Ticket',
    description: 'Support request form with issue category, priority, and screenshot attachment.',
    category: 'support',
    icon: '🎧',
    accentColor: 'rgba(99,102,241,0.8)',
    estimatedTime: '2-3 min',
    fieldCount: 8,
    tags: ['support', 'helpdesk', 'tickets', 'customer service'],
    submitButtonText: 'Submit Support Ticket',
    successMessage: 'Support ticket created! You will receive a confirmation email. Expected response time: 24-48 hours.',
    fields: [
      {
        id: uuid(), type: 'short_text', label: 'Full Name',
        placeholder: 'Your name', required: true,
      },
      {
        id: uuid(), type: 'email', label: 'Email Address',
        placeholder: 'your@email.com', required: true,
      },
      {
        id: uuid(), type: 'dropdown', label: 'Issue Category',
        required: true,
        options: [
          { id: uuid(), label: '💳 Billing & Payments' },
          { id: uuid(), label: '🔐 Account & Access' },
          { id: uuid(), label: '🐛 Bug / Technical Issue' },
          { id: uuid(), label: '📦 Product Question' },
          { id: uuid(), label: '🔗 Integration Help' },
          { id: uuid(), label: '📊 Data & Export' },
          { id: uuid(), label: '🗑️ Cancellation / Refund' },
          { id: uuid(), label: '❓ Other' },
        ],
      },
      {
        id: uuid(), type: 'dropdown', label: 'Priority',
        required: true,
        options: [
          { id: uuid(), label: '🔴 Urgent — Cannot work at all' },
          { id: uuid(), label: '🟠 High — Major impact on work' },
          { id: uuid(), label: '🟡 Normal — Can work around it' },
          { id: uuid(), label: '🟢 Low — Minor issue' },
        ],
      },
      {
        id: uuid(), type: 'short_text', label: 'Subject',
        placeholder: 'Brief description of your issue',
        required: true,
      },
      {
        id: uuid(), type: 'rich_text', label: 'Describe your issue in detail',
        placeholder: 'What happened? What were you trying to do? What error did you see?',
        required: true,
      },
      {
        id: uuid(), type: 'screenshot', label: 'Screenshot (optional)',
        required: false,
        helpText: 'Attach a screenshot of the error or issue',
      },
      {
        id: uuid(), type: 'confirm', label: 'I agree to the support terms and privacy policy.',
        required: true,
      },
    ],
  },

  // ════════════════════════════════════════
  // RESEARCH TEMPLATES
  // ════════════════════════════════════════

  {
    id: 'user-research-survey',
    name: 'User Research Survey',
    description: 'UX research survey with demographic questions, workflow analysis, and usability ratings.',
    category: 'research',
    icon: '🔬',
    accentColor: 'rgba(6,182,212,0.8)',
    estimatedTime: '6-8 min',
    fieldCount: 11,
    tags: ['ux', 'research', 'survey', 'usability'],
    submitButtonText: 'Submit Survey',
    successMessage: 'Survey complete! Your responses help us build better products. Thank you for your time.',
    fields: [
      {
        id: uuid(), type: 'dropdown', label: 'How often do you use our product?',
        required: true,
        options: [
          { id: uuid(), label: 'Multiple times per day' },
          { id: uuid(), label: 'Once a day' },
          { id: uuid(), label: 'A few times a week' },
          { id: uuid(), label: 'Once a week' },
          { id: uuid(), label: 'A few times a month' },
          { id: uuid(), label: 'Rarely' },
        ],
      },
      {
        id: uuid(), type: 'dropdown', label: 'What is your primary role?',
        required: true,
        options: [
          { id: uuid(), label: 'Software Engineer' },
          { id: uuid(), label: 'Product Manager' },
          { id: uuid(), label: 'Designer' },
          { id: uuid(), label: 'Data Analyst' },
          { id: uuid(), label: 'Marketing' },
          { id: uuid(), label: 'Founder / CEO' },
          { id: uuid(), label: 'Student' },
          { id: uuid(), label: 'Other' },
        ],
      },
      {
        id: uuid(), type: 'star_rating', label: 'How easy is the product to use?',
        required: true, maxRating: 5,
        helpText: '1 = Very difficult, 5 = Extremely easy',
      },
      {
        id: uuid(), type: 'star_rating', label: 'How well does the product meet your needs?',
        required: true, maxRating: 5,
      },
      {
        id: uuid(), type: 'checkbox', label: 'What tasks do you primarily use the product for?',
        required: true,
        options: [
          { id: uuid(), label: 'Collecting feedback' },
          { id: uuid(), label: 'Running surveys' },
          { id: uuid(), label: 'Job applications' },
          { id: uuid(), label: 'Bug reporting' },
          { id: uuid(), label: 'Event registration' },
          { id: uuid(), label: 'Lead generation' },
          { id: uuid(), label: 'Internal team forms' },
        ],
      },
      {
        id: uuid(), type: 'rich_text', label: 'Describe your typical workflow when using the product',
        placeholder: 'Walk us through how you use it from start to finish...',
        required: true,
      },
      {
        id: uuid(), type: 'rich_text', label: 'What is the biggest challenge you face?',
        placeholder: 'Be as specific as possible...',
        required: true,
      },
      {
        id: uuid(), type: 'rich_text', label: 'What would make you a power user?',
        placeholder: 'What features or improvements would change your workflow?',
        required: false,
      },
      {
        id: uuid(), type: 'dropdown', label: 'Would you participate in a 30-min video interview?',
        required: false,
        options: [
          { id: uuid(), label: 'Yes — happy to help!' },
          { id: uuid(), label: 'Maybe — depends on timing' },
          { id: uuid(), label: 'No — surveys only' },
        ],
      },
      {
        id: uuid(), type: 'email', label: 'Email (for interview follow-up)',
        placeholder: 'Optional', required: false,
      },
      {
        id: uuid(), type: 'screenshot', label: 'Screenshot of your current setup (optional)',
        required: false,
        helpText: 'Share a screenshot of how you use the product — very helpful for research!',
      },
    ],
  },

  // ════════════════════════════════════════
  // EVENTS TEMPLATES
  // ════════════════════════════════════════

  {
    id: 'event-registration',
    name: 'Event Registration',
    description: 'Conference or event registration with dietary requirements, session preferences, and t-shirt sizing.',
    category: 'events',
    icon: '🎟️',
    accentColor: 'rgba(16,185,129,0.8)',
    estimatedTime: '3-4 min',
    fieldCount: 10,
    tags: ['events', 'conference', 'registration', 'rsvp'],
    submitButtonText: 'Complete Registration',
    successMessage: 'You are registered! Check your email for confirmation and event details.',
    fields: [
      {
        id: uuid(), type: 'short_text', label: 'Full Name',
        placeholder: 'Name as it will appear on badge', required: true,
      },
      {
        id: uuid(), type: 'email', label: 'Email Address',
        placeholder: 'your@email.com', required: true,
        helpText: 'Confirmation and updates will be sent here',
      },
      {
        id: uuid(), type: 'short_text', label: 'Job Title',
        placeholder: 'e.g. CTO, Lead Designer', required: false,
      },
      {
        id: uuid(), type: 'short_text', label: 'Company / Organization',
        placeholder: 'Your company name', required: false,
      },
      {
        id: uuid(), type: 'dropdown', label: 'Ticket Type',
        required: true,
        options: [
          { id: uuid(), label: '🎟️ General Admission' },
          { id: uuid(), label: '⭐ VIP — All access' },
          { id: uuid(), label: '🎓 Student Ticket' },
          { id: uuid(), label: '🌐 Virtual / Online' },
          { id: uuid(), label: '🗣️ Speaker' },
          { id: uuid(), label: '🤝 Sponsor' },
        ],
      },
      {
        id: uuid(), type: 'checkbox', label: 'Sessions of Interest',
        required: false,
        options: [
          { id: uuid(), label: 'Keynote presentations' },
          { id: uuid(), label: 'Technical workshops' },
          { id: uuid(), label: 'Panel discussions' },
          { id: uuid(), label: 'Networking sessions' },
          { id: uuid(), label: 'Hackathon / Build sessions' },
          { id: uuid(), label: 'Career fair' },
        ],
      },
      {
        id: uuid(), type: 'dropdown', label: 'Dietary Requirements',
        required: false,
        options: [
          { id: uuid(), label: 'No restrictions' },
          { id: uuid(), label: 'Vegetarian' },
          { id: uuid(), label: 'Vegan' },
          { id: uuid(), label: 'Halal' },
          { id: uuid(), label: 'Kosher' },
          { id: uuid(), label: 'Gluten free' },
          { id: uuid(), label: 'Nut allergy' },
          { id: uuid(), label: 'Other (specify in notes)' },
        ],
      },
      {
        id: uuid(), type: 'dropdown', label: 'T-Shirt Size',
        required: false,
        options: [
          { id: uuid(), label: 'XS' },
          { id: uuid(), label: 'S' },
          { id: uuid(), label: 'M' },
          { id: uuid(), label: 'L' },
          { id: uuid(), label: 'XL' },
          { id: uuid(), label: '2XL' },
          { id: uuid(), label: '3XL' },
          { id: uuid(), label: 'No t-shirt' },
        ],
      },
      {
        id: uuid(), type: 'short_text', label: 'Special Accommodations',
        placeholder: 'Accessibility needs, dietary notes, etc.',
        required: false,
      },
      {
        id: uuid(), type: 'confirm', label: 'I confirm my registration and agree to the event terms and code of conduct.',
        required: true,
      },
    ],
  },

  // ════════════════════════════════════════
  // ONBOARDING TEMPLATES
  // ════════════════════════════════════════

  {
    id: 'new-employee-onboarding',
    name: 'New Employee Onboarding',
    description: 'Employee intake form collecting personal details, IT setup preferences, and emergency contacts.',
    category: 'onboarding',
    icon: '🚀',
    accentColor: 'rgba(236,72,153,0.8)',
    estimatedTime: '5-7 min',
    fieldCount: 13,
    tags: ['hr', 'onboarding', 'employee', 'new hire'],
    submitButtonText: 'Submit Onboarding Form',
    successMessage: 'Welcome to the team! HR will review your information and set up your accounts within 24 hours.',
    fields: [
      {
        id: uuid(), type: 'short_text', label: 'Legal Full Name',
        placeholder: 'As it appears on your ID', required: true,
      },
      {
        id: uuid(), type: 'short_text', label: 'Preferred Name',
        placeholder: 'What you like to be called', required: false,
      },
      {
        id: uuid(), type: 'email', label: 'Personal Email',
        placeholder: 'personal@email.com', required: true,
        helpText: 'Used before your work account is set up',
      },
      {
        id: uuid(), type: 'short_text', label: 'Phone Number',
        placeholder: '+1 555 000 0000', required: true,
      },
      {
        id: uuid(), type: 'short_text', label: 'Home Address',
        placeholder: '123 Main St, City, State, ZIP', required: true,
      },
      {
        id: uuid(), type: 'short_text', label: 'Emergency Contact Name',
        placeholder: 'Full name', required: true,
      },
      {
        id: uuid(), type: 'short_text', label: 'Emergency Contact Phone',
        placeholder: '+1 555 000 0000', required: true,
      },
      {
        id: uuid(), type: 'dropdown', label: 'Operating System Preference',
        required: true,
        options: [
          { id: uuid(), label: 'macOS' },
          { id: uuid(), label: 'Windows' },
          { id: uuid(), label: 'Linux (Ubuntu)' },
          { id: uuid(), label: 'No preference' },
        ],
      },
      {
        id: uuid(), type: 'checkbox', label: 'Tools / Software you use regularly',
        required: false,
        options: [
          { id: uuid(), label: 'Slack' },
          { id: uuid(), label: 'VS Code' },
          { id: uuid(), label: 'Figma' },
          { id: uuid(), label: 'Notion' },
          { id: uuid(), label: 'GitHub' },
          { id: uuid(), label: 'Jira' },
          { id: uuid(), label: 'Linear' },
          { id: uuid(), label: 'Google Workspace' },
        ],
      },
      {
        id: uuid(), type: 'dropdown', label: 'T-Shirt Size (for welcome kit)',
        required: true,
        options: [
          { id: uuid(), label: 'XS' },
          { id: uuid(), label: 'S' },
          { id: uuid(), label: 'M' },
          { id: uuid(), label: 'L' },
          { id: uuid(), label: 'XL' },
          { id: uuid(), label: '2XL' },
        ],
      },
      {
        id: uuid(), type: 'rich_text', label: 'Anything you want the team to know about you?',
        placeholder: 'Fun facts, working style, timezone, hobbies...',
        required: false,
      },
      {
        id: uuid(), type: 'pdf_upload', label: 'Upload ID Document',
        required: true, maxFileSizeMB: 5,
        helpText: 'Passport, drivers license, or national ID (PDF or image)',
      },
      {
        id: uuid(), type: 'confirm', label: 'I confirm all information submitted is accurate.',
        required: true,
      },
    ],
  },

  // ════════════════════════════════════════
  // FINANCE TEMPLATES
  // ════════════════════════════════════════

  {
    id: 'expense-reimbursement',
    name: 'Expense Reimbursement',
    description: 'Employee expense claim form with category, amount, receipt upload, and approval routing.',
    category: 'finance',
    icon: '💰',
    accentColor: 'rgba(234,179,8,0.8)',
    estimatedTime: '3-4 min',
    fieldCount: 9,
    tags: ['finance', 'expenses', 'reimbursement', 'receipts'],
    submitButtonText: 'Submit Expense Claim',
    successMessage: 'Expense claim submitted! Finance will review and process within 5-7 business days.',
    fields: [
      {
        id: uuid(), type: 'short_text', label: 'Employee Name',
        placeholder: 'Your full name', required: true,
      },
      {
        id: uuid(), type: 'email', label: 'Work Email',
        placeholder: 'you@company.com', required: true,
      },
      {
        id: uuid(), type: 'short_text', label: 'Department',
        placeholder: 'e.g. Engineering, Marketing', required: true,
      },
      {
        id: uuid(), type: 'dropdown', label: 'Expense Category',
        required: true,
        options: [
          { id: uuid(), label: '✈️ Travel — Flights' },
          { id: uuid(), label: '🏨 Travel — Hotel / Accommodation' },
          { id: uuid(), label: '🚗 Travel — Ground Transport' },
          { id: uuid(), label: '🍽️ Meals & Entertainment' },
          { id: uuid(), label: '💻 Software & Subscriptions' },
          { id: uuid(), label: '📚 Books & Learning' },
          { id: uuid(), label: '🖥️ Hardware & Equipment' },
          { id: uuid(), label: '📦 Office Supplies' },
          { id: uuid(), label: '🎪 Conference & Events' },
          { id: uuid(), label: '❓ Other' },
        ],
      },
      {
        id: uuid(), type: 'number', label: 'Amount (USD)',
        placeholder: '0.00', required: true,
        helpText: 'Enter amount in USD. Include tax.',
      },
      {
        id: uuid(), type: 'short_text', label: 'Expense Date',
        placeholder: 'MM/DD/YYYY', required: true,
      },
      {
        id: uuid(), type: 'rich_text', label: 'Business Purpose / Description',
        placeholder: 'Why was this expense necessary? What was it for?',
        required: true,
        helpText: 'Be specific — vague descriptions delay approval',
      },
      {
        id: uuid(), type: 'pdf_upload', label: 'Receipt (PDF)',
        required: true, maxFileSizeMB: 10,
        helpText: 'Upload original receipt. Screenshots accepted.',
      },
      {
        id: uuid(), type: 'confirm', label: 'I certify this expense was for legitimate business purposes.',
        required: true,
      },
    ],
  },
]

// Helper to get templates by category
export function getTemplatesByCategory(
  category: TemplateCategory
): FormTemplate[] {
  return FORM_TEMPLATES.filter(t => t.category === category)
}

// Helper to search templates
export function searchTemplates(query: string): FormTemplate[] {
  const q = query.toLowerCase()
  return FORM_TEMPLATES.filter(t =>
    t.name.toLowerCase().includes(q) ||
    t.description.toLowerCase().includes(q) ||
    t.tags.some(tag => tag.includes(q))
  )
}

// Convert template to a starting FormSchema
export function templateToSchema(
  template: FormTemplate,
  walletAddress: string
): Partial<FormSchema> {
  return {
    id: uuid(),
    title: template.name,
    description: template.description,
    fields: template.fields.map(f => ({ ...f, id: uuid() })),
    createdBy: walletAddress,
    createdAt: new Date().toISOString(),
    isPublished: false,
    accentColor: template.accentColor,
    submitButtonText: template.submitButtonText,
    successMessage: template.successMessage,
    schemaBlobId: '',
  }
}
