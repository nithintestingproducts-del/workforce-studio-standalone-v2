import type { FlowConfig } from '../flowTypes';

/*
  something Knowledge Curator learns from (resolved tickets, feedback or a scheduled check), Knowledge Curator drafting, checking and updating an article, and it ending in the knowledge base or with knowledge managers.
  Where it goes in the Studio: Knowledge Curator > Overview > How it works. The words, shapes and colours below are the designer's (5-knowledge-curator.html); every wait is in beat.ts.
*/
export const knowledgeCuratorFlow: FlowConfig = {
  id: 'knowledge-curator',
  worker: 'kc',
  title: 'Knowledge Curator How It Works',
  label: 'Animated diagram: Knowledge Curator learns from resolved tickets, feedback or a schedule, drafts, checks and updates an article, and it ends in the knowledge base or with knowledge managers.',
  theme: {
    digit: '#F29E0D',
    lc: '#c4a184',
    cc: '#8a5a3c',
    rt: '#7a4b2c',
    rb: '#f4ece5',
    pat: '#8a5a3c',
  },
  copy: {
    heading: 'How it works',
    sub: 'Follow one lesson from where it comes from to how it ends. Tap one to watch it run.',
    idle: 'A resolved ticket is a lesson, not a request. Nobody waits on it.',
    take: 'Knowledge Curator takes it.',
  },
  digit: {
    x: 496.06,
    y: 204.9,
    w: 55,
    h: 45.04,
    shape: [
      {
        tag: 'path',
        d: 'M25.36 4.95L9.67 0.31C4.84 -1.11 0 2.49 0 7.53V31.59C0 34.93 2.19 37.86 5.39 38.81L25.36 44.73C26.76 45.14 28.24 45.14 29.63 44.73L49.60 38.81C52.80 37.86 55 34.93 55 31.59V7.53C55 2.49 50.15 -1.11 45.32 0.31L29.63 4.95C28.23 5.37 26.75 5.37 25.36 4.95Z',
      },
    ],
    eyes: { x: 15.01, y: 18.34, w: 8.12, h: 9.78, gap: 8.63, r: 2.44 },
  },
  pattern: {
    transform: 'translate(30 46.59)',
    opacity: 0.2,
    paths: [
      'M521.4 146.3C528.8 144.1 536.2 149.6 536.2 157.4V195.0C536.2 200.1 532.9 204.6 528.0 206.0L496.8 215.3H496.8C494.7 215.9 492.4 215.9 490.2 215.3L459.0 206.0C454.1 204.6 450.8 200.1 450.8 195.0V157.4C450.8 149.6 458.2 144.1 465.6 146.3L490.1 153.6C492.2 154.2 494.4 154.2 496.5 153.7L496.9 153.6L521.4 146.3Z',
      'M532.9 132.1C543.4 129.0 553.9 136.8 553.9 147.7V200.8C553.9 208.0 549.1 214.4 542.2 216.5L498.2 229.5H498.2C495.1 230.4 491.9 230.4 488.9 229.5L444.9 216.5C437.9 214.4 433.1 208.0 433.1 200.8V147.7C433.1 136.8 443.7 129.0 454.1 132.1L488.7 142.3C491.8 143.2 495.2 143.2 498.3 142.3L532.9 132.1Z',
      'M544.8 117.3C558.5 113.2 572.2 123.5 572.2 137.7V206.8C572.2 216.3 566.0 224.6 556.9 227.3L499.6 244.3H499.6C495.9 245.4 491.9 245.5 488.2 244.5L487.4 244.3L430.1 227.3C421.0 224.6 414.8 216.3 414.8 206.8V137.7C414.8 123.5 428.6 113.2 442.3 117.3L487.3 130.6C491.3 131.8 495.7 131.8 499.7 130.6L544.8 117.3Z',
      'M558.6 100.1C576.0 94.9 593.5 108.0 593.5 126.1V213.9C593.5 225.9 585.6 236.5 574.0 239.9L501.2 261.5C496.2 263.0 490.8 263.0 485.8 261.5L413.0 239.9C401.4 236.5 393.5 225.9 393.5 213.9V126.1C393.5 108.0 411.0 94.9 428.5 100.1L485.6 117.0C490.8 118.5 496.2 118.5 501.4 117.0L558.6 100.1Z',
      'M574.2 80.6C595.8 74.2 617.6 90.4 617.6 113.0V221.8C617.6 236.8 607.8 250.0 593.4 254.2L503.1 281.0H503.1C496.9 282.8 490.2 282.8 483.9 281.0H483.9L393.6 254.2C379.3 250.0 369.4 236.8 369.4 221.8V113.0C369.4 90.4 391.2 74.2 412.8 80.6L483.8 101.6V101.6C490.1 103.5 496.9 103.5 503.3 101.6L574.2 80.6Z',
      'M591.1 59.5C617.4 51.7 643.8 71.4 643.8 98.8V230.5C643.8 248.6 631.8 264.6 614.4 269.7L505.1 302.1C497.6 304.3 489.5 304.3 481.9 302.1L372.6 269.7C355.2 264.6 343.3 248.6 343.3 230.5V98.8C343.3 71.4 369.6 51.7 395.9 59.5L481.7 84.9C489.4 87.2 497.6 87.2 505.3 84.9H505.3L591.1 59.5Z',
      'M612.9 32.4C645.1 22.9 677.3 46.9 677.3 80.5V241.5C677.3 263.8 662.7 283.3 641.4 289.6L507.8 329.2C498.5 332.0 488.6 332.0 479.3 329.2L345.6 289.6C324.3 283.3 309.7 263.8 309.7 241.5V80.5C309.7 46.9 341.9 22.9 374.1 32.4L479.1 63.5C488.5 66.3 498.5 66.3 507.9 63.5L612.9 32.4Z',
      'M636.7 2.7C675.3 -8.6 714.1 20.2 714.1 60.4V253.7C714.1 279.9 697.1 303.1 672.1 311.0L670.9 311.4L510.6 358.9C499.5 362.2 487.6 362.2 476.4 358.9L316.1 311.4C290.5 303.8 272.9 280.3 272.9 253.7V60.4L272.9 59.5C273.5 19.7 312.0 -8.5 350.3 2.7L476.3 40.0C487.5 43.3 499.5 43.3 510.8 40.0L636.7 2.7Z',
      'M662.3 -29.0C707.8 -42.5 753.5 -8.4 753.5 38.9V266.7C753.5 298.1 732.8 325.8 702.6 334.8L513.7 390.7C500.5 394.6 486.5 394.6 473.3 390.7L284.4 334.8C254.2 325.8 233.5 298.1 233.5 266.7V38.9L233.5 37.8C234.2 -9.0 279.5 -42.4 324.7 -29.0L473.2 14.8C486.4 18.7 500.5 18.7 513.8 14.8L662.3 -29.0Z',
      'M693.1 -67.4C747.0 -83.4 801.1 -43.1 801.1 13.0V282.4C801.1 319.6 776.6 352.3 740.9 362.9L517.4 429.1C501.8 433.8 485.3 433.8 469.6 429.1L246.2 362.9C210.4 352.3 186.0 319.6 186.0 282.4V13.0C186.0 -43.1 240.0 -83.4 293.9 -67.4L469.5 -15.4C485.1 -10.8 501.8 -10.8 517.5 -15.4L693.1 -67.4Z',
      'M724.4 -106.4C786.8 -124.9 849.3 -78.2 849.3 -13.2V298.3C849.3 341.4 821.0 379.3 779.7 391.5L521.1 468.1C503.1 473.5 484.0 473.5 465.9 468.1L207.4 391.5C166.0 379.3 137.7 341.4 137.7 298.3V-13.2C137.7 -78.2 200.2 -124.9 262.6 -106.4L465.7 -46.3C483.8 -40.9 503.1 -40.9 521.3 -46.3V-46.3L724.4 -106.4Z',
      'M752.3 -141.2C822.3 -161.9 892.4 -109.6 892.4 -36.7V312.5C892.4 360.8 860.7 403.3 814.3 417.1L524.5 502.9H524.5C504.6 508.8 483.5 508.9 463.5 503.2L462.5 502.9L172.7 417.1C126.3 403.3 94.6 360.8 94.6 312.5V-36.7C94.6 -109.6 164.8 -161.9 234.7 -141.2L462.4 -73.8C482.7 -67.8 504.3 -67.8 524.6 -73.8L752.3 -141.2Z',
      'M786.5 -183.8C865.7 -207.2 945.2 -148.0 945.2 -65.4V330.0C945.2 384.6 909.2 432.8 856.7 448.3L528.6 545.5V545.5C505.7 552.3 481.4 552.3 458.4 545.5L130.3 448.3C77.8 432.8 41.9 384.6 41.9 330.0V-65.4C41.9 -148.0 121.3 -207.2 200.5 -183.8L458.3 -107.5C481.2 -100.7 505.7 -100.7 528.7 -107.5L786.5 -183.8Z',
      'M813.5 -217.4C900.0 -243.0 986.8 -178.3 986.8 -88.1V343.7C986.8 403.4 947.5 456.0 890.2 473.0L531.8 579.2C507.3 586.5 481.1 586.6 456.4 579.5L455.2 579.2L96.8 473.0C39.5 456.0 0.2 403.4 0.2 343.7V-88.1C0.2 -178.3 87.0 -243.0 173.5 -217.4L455.0 -134.1C480.1 -126.6 506.8 -126.6 532.0 -134.1L813.5 -217.4Z',
    ],
  },
  steps: ['Drafts', 'Checks', 'Updates'],
  sources: [
    { key: 'resolved', label: 'Resolved', icon: 'resolved' },
    { key: 'feedback', label: 'Feedback', icon: 'feedback' },
    { key: 'schedule', label: 'Schedule', icon: 'schedule' },
  ],
  endings: [
    { key: 'kb', kind: 'done', icon: 'book', title: 'Published', sub: 'In your knowledge base' },
    {
      key: 'managers',
      kind: 'person',
      icon: 'people',
      title: 'Knowledge managers',
      sub: 'Writes it',
    },
  ],
  scenes: [
    {
      key: '38-tickets-solved-the-same-w',
      tab: '38 tickets solved the same way',
      source: 'resolved',
      ending: 'kb',
      header: '38 resolved · Network',
      name: 'From 38 tickets',
      text: '“38 tickets solved the same way”',
      arrive: 'It learns from 38 resolved tickets: what was asked and how it was fixed.',
      steps: [
        'Drafts: Drafts one article from the fix.',
        'Checks: Checks it does not repeat an article.',
      ],
      skip: [2],
      end: 'Published by Knowledge Curator.',
    },
    {
      key: 'two-wi-fi-articles-disagree',
      tab: 'Two Wi-Fi articles disagree',
      source: 'schedule',
      ending: 'kb',
      header: '2 articles · Workplace',
      name: 'Weekly check',
      text: '“Two Wi-Fi articles disagree”',
      arrive: 'A weekly check finds two Wi-Fi articles that disagree.',
      steps: [
        null,
        'Checks: Finds the contradiction.',
        'Updates: Proposes one fix, with a diff.',
      ],
      skip: [0],
      end: 'Published by Knowledge Curator.',
    },
    {
      key: 'answer-marked-unhelpful-pare',
      tab: 'Answer marked unhelpful: parental leave',
      source: 'feedback',
      ending: 'managers',
      header: '1 answer · People',
      name: 'From feedback',
      text: '“Answer marked unhelpful: parental leave”',
      arrive: 'Someone marks the parental leave answer as unhelpful.',
      steps: [null, null, 'Updates: The article is out of date.'],
      skip: [0, 1],
      end: 'Handed to Knowledge managers.',
    },
  ],
};
