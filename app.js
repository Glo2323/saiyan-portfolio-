(() => {
  const world = document.getElementById('world');
  const viewport = document.getElementById('viewport');
  const islandsLayer = document.getElementById('islandsLayer');
  const character = document.getElementById('character');
  const infoPanel = document.getElementById('infoPanel');
  const panelKicker = document.getElementById('panelKicker');
  const panelTitle = document.getElementById('panelTitle');
  const panelBody = document.getElementById('panelBody');
  const closePanel = document.getElementById('closePanel');
  const introHint = document.getElementById('introHint');
  const formNameEl = document.getElementById('formName');
  const navList = document.getElementById('navList');
  const navPanel = document.getElementById('navPanel');
  const menuToggle = document.getElementById('menuToggle');
  const commandActions = document.getElementById('commandActions');
  const canvas = document.getElementById('particleCanvas');
  const ctx = canvas.getContext('2d');
  const worldLines = document.getElementById('worldLines');
  const starCanvas = document.getElementById('starCanvas');
  const starCtx = starCanvas ? starCanvas.getContext('2d') : null;
  const landingImpact = document.getElementById('landingImpact');
  const hyperspaceOverlay = document.getElementById('hyperspaceOverlay');
  // Accessibility: honour the OS "reduce motion" preference for ambient, non-essential motion.
  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReducedMotion = () => reduceMotionQuery.matches;
  const transformPanel = document.getElementById('transformPanel');
  const transformHandle = document.getElementById('transformHandle');
  const transformToggle = document.getElementById('transformToggle');
  const transformBody = document.getElementById('transformBody');
  const galaxyToggle = document.getElementById('galaxyToggle');
  const galaxyTooltip = document.getElementById('galaxyTooltip');
  const galaxyHud = document.getElementById('galaxyHud');
  const galaxyCurrentOrbit = document.getElementById('galaxyCurrentOrbit');
  const charMarker = document.getElementById('charMarker');
  const charMarkerExplorer = document.getElementById('charMarkerExplorer');
  const charMarkerOrbit = document.getElementById('charMarkerOrbit');
  // Scouter HUD / radar
  const scouterOrbit = document.getElementById('scouterOrbit');
  const scouterForm = document.getElementById('scouterForm');
  const scouterMission = document.getElementById('scouterMission');
  const scouterRadar = document.getElementById('scouterRadar');
  const radarCtx = scouterRadar ? scouterRadar.getContext('2d') : null;
  const openBriefBtn = document.getElementById('openBrief');
  const welcomeOverlay = document.getElementById('welcomeOverlay');
  const welcomeStart = document.getElementById('welcomeStart');
  const welcomeClose = document.getElementById('welcomeClose');
  const briefBoot = document.getElementById('briefBoot');
  const briefGuide = document.getElementById('briefGuide');
  const bootClose = document.getElementById('bootClose');
  const briefSkip = document.getElementById('briefSkip');
  const appRoot = document.getElementById('app');
  const ssj2Bolts = character ? Array.from(character.querySelectorAll('.ssj2-bolts .bolt')) : [];

  const PROFILE = {
    name: 'Messie Rutayomba',
    title: 'Software Developer | Java • DevOps • Problem Solving',
    lead: 'Welcome to my corner of the galaxy.',
    bio: [
      'I am a software developer with a passion for building practical solutions and continuously expanding my technical skills. My journey combines real-world leadership experience with hands-on software development, giving me a unique perspective on both technology and teamwork.',
      'I am currently pursuing Software Application Development through Year Up United, where I am strengthening my skills in Java development, object-oriented design, API design, data management, and professional communication.',
      'My long-term goal is to build a career in software engineering and DevOps, working with modern technologies to solve meaningful problems and create reliable systems.',
    ],
    mission: [
      'Build real-world software applications',
      'Strengthen Java development skills',
      'Explore DevOps and cloud technologies',
      'Continue growing as an engineer',
      'Contribute to impactful technology projects',
    ],
    values: ['Continuous Learning', 'Problem Solving', 'Leadership', 'Reliability', 'Innovation'],
    facts: [
      { label: 'Location', value: 'Corinth, Texas' },
      { label: 'Current Path', value: 'Software Application Development' },
      { label: 'Interests', value: 'Software Engineering • DevOps • System Design • Technology Innovation' },
      { label: 'Status', value: 'Exploring the galaxy one project at a time.' },
    ],
    powerLevel: 'OVER 9000',
    missionStatus: 'Exploring Galaxy',
    github: 'https://github.com/Glo2323',
    linkedin: 'https://www.linkedin.com/in/messie-rutayomba/',
    resume: 'assets/Messie_Rutayomba_Resume.html',
  };

  function profilePanelHTML() {
    const bio = PROFILE.bio.map(p => `<p class="profile-summary">${p}</p>`).join('');
    const mission = PROFILE.mission.map(item => `<li>${item}</li>`).join('');
    const values = PROFILE.values.map(v => `<li><span aria-hidden="true">⚡</span> ${v}</li>`).join('');
    const facts = PROFILE.facts.map(f => `<div><dt>${f.label}</dt><dd>${f.value}</dd></div>`).join('');
    return `
      <article class="profile-card">
        <p class="profile-card-kicker">Explorer Dossier</p>
        <h3 class="profile-name">${PROFILE.name}</h3>
        <p class="profile-role">${PROFILE.title}</p>
        <p class="profile-lead">${PROFILE.lead}</p>
        ${bio}
        <p class="profile-mission-label">Current Mission</p>
        <ul class="profile-list">${mission}</ul>
        <p class="profile-mission-label">Core Values</p>
        <ul class="profile-values">${values}</ul>
        <p class="profile-mission-label">Explorer Profile</p>
        <dl class="profile-facts">${facts}</dl>
        <div class="profile-actions cta-row">
          <a class="btn profile-btn" href="${PROFILE.resume}" target="_blank" rel="noopener noreferrer" aria-label="Open resume in a new tab">
            <span class="icon" aria-hidden="true">📄</span><span>Resume</span>
          </a>
          <a class="btn secondary profile-btn" href="${PROFILE.github}" target="_blank" rel="noopener noreferrer" aria-label="Open GitHub in a new tab">
            <span class="icon icon-svg" aria-hidden="true"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" focusable="false"><path d="M8 0C3.58 0 0 3.58 0 8a8 8 0 0 0 5.47 7.59c.4.07.55-.17.55-.38l-.01-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.05-.49.05-.49.8.06 1.23.83 1.23.83.71 1.22 1.87.87 2.33.67.07-.52.28-.87.5-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.6 7.6 0 0 1 8 3.87c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48l-.01 2.2c0 .21.15.46.55.38A8 8 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg></span><span>GitHub</span>
          </a>
          <a class="btn secondary profile-btn" href="${PROFILE.linkedin}" target="_blank" rel="noopener noreferrer" aria-label="Open LinkedIn in a new tab">
            <span class="icon icon-svg" aria-hidden="true"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" focusable="false"><path d="M0 1.146C0 .513.526 0 1.175 0h13.65C15.474 0 16 .513 16 1.146v13.708c0 .633-.526 1.146-1.175 1.146H1.175C.526 16 0 15.487 0 14.854V1.146zm4.943 12.248V6.169H2.542v7.225h2.401zm-1.2-8.212c.837 0 1.358-.554 1.358-1.248-.015-.709-.52-1.248-1.342-1.248-.822 0-1.359.54-1.359 1.248 0 .694.521 1.248 1.327 1.248h.016zm4.908 8.212V9.359c0-.216.016-.432.08-.586.173-.431.568-.878 1.232-.878.869 0 1.216.662 1.216 1.634v3.865h2.401V9.25c0-2.22-1.184-3.252-2.764-3.252-1.274 0-1.845.7-2.165 1.193v.025h-.016a5.54 5.54 0 0 1 .016-.025V6.169h-2.4c.03.678 0 7.225 0 7.225h2.4z"/></svg></span><span>LinkedIn</span>
          </a>
        </div>
      </article>`;
  }

  const nebulaEls = [
    { el: document.querySelector('.nebula-a'), factor: 0.014, base: '' },
    { el: document.querySelector('.nebula-b'), factor: 0.022, base: '' },
    { el: document.querySelector('.nebula-c'), factor: 0.018, base: '' },
    { el: document.querySelector('.nebula-band'), factor: 0.026, base: 'rotate(-18deg)' },
  ];
  let starLayers = [];
  let starCanvasW = 0;
  let starCanvasH = 0;

  const WORLD_W = 4600;
  const WORLD_H = 4100;
  // Solar system: all portfolio planets orbit a single central sun (heliocentric).
  const SUN = { x: WORLD_W / 2, y: WORLD_H / 2, r: 92, name: 'Solar Core' };
  const START_POS = { x: WORLD_W / 2, y: WORLD_H - 420 };

  // Character configuration (easy to modify/customize later). Avoid hardcoded appearance values elsewhere.
  const CHARACTER_CONFIG = {
    skinTone: '#7d5138',      // medium brown
    skinHighlight: '#a06d50',
    skinShadow: '#573525',
    lip: '#9c5f50',
    eyeColor: '#4a2f1b',      // dark brown eyes
    outfit: {
      gi: '#3b3d47',          // dark grey wrap tunic
      giHighlight: '#555763',  // fabric top-light
      giShadow: '#25262d',     // deep fold shadow
      shirt: '#2a2a33',       // black long-sleeved undershirt
      sash: '#c22a30',
      sashLight: '#e4474a',
      sashShadow: '#7f141c',
      pants: '#2a2a33',       // loose black trousers
      boots: '#b9bcc8',        // shading and trim of the white boots
      bootsLight: '#f3f3f6',
      sole: '#4a4b55',
      potara: '#35c46a',      // green Potara earring with a gold setting
      gold: '#e8b440',
      ring: '#d5dae4',        // Time Ring
    },
    hair: {
      style: 'twists',        // two-strand twists, middle part, jaw length
      length: 'medium',
      base: '#0b0b0d',        // natural dark black
      highlight: '#2a2e39',
      shadow: '#040407',
    },
    // Per-form visual profile (aura/hair/lighting/behavior). Palette drives trail, bursts, hyperspace.
    // Hairstyle remains identifiable in every transformation: the same middle-parted twists rise, lengthen and change colour, never replaced.
    formProfiles: {
      base: {
        name: 'Base Form',
        dot: '#dfefff',
        colors: ['#ffffff', '#dfefff', '#9fdcff'],
        hair: { base: '#0b0b0d', highlight: '#2a2e39', shadow: '#040407' },
        eye: '#4a2f1b',
        aura: { color: '#eaf6ff', color2: '#ffffff', glow: 'rgba(160,220,255,.28)', scale: 0.56, opacity: 0.08 },
        hairPose: { lift: 0.01, spread: 0.0, flow: 0.02, rigidity: 0.38, float: 0.0, energy: 0.05 },
      },
      ssj: {
        name: 'Super Saiyan',
        dot: '#ffd84f',
        colors: ['#ffd84f', '#fff0a8', '#fff7d1'],
        hair: { base: '#d6a018', highlight: '#ffd966', shadow: '#8a5e00' }, // golden twists
        eye: '#2f7f5f',
        aura: { color: '#ffd84f', color2: '#fff4bf', glow: 'rgba(255,216,79,.62)', scale: 1.02, opacity: 0.42 },
        hairPose: { lift: 0.22, spread: 0.08, flow: 0.05, rigidity: 0.6, float: 0.02, energy: 0.48 },
      },
      ssj2: {
        name: 'Super Saiyan 2',
        dot: '#ffe066',
        colors: ['#ffd84f', '#fff4bf', '#fffbe0'],
        hair: { base: '#e0ad16', highlight: '#ffe07a', shadow: '#936400' },
        eye: '#2f9b6b',
        aura: { color: '#ffe066', color2: '#fff9d6', glow: 'rgba(255,230,120,.7)', scale: 1.12, opacity: 0.5 },
        hairPose: { lift: 0.32, spread: 0.1, flow: 0.05, rigidity: 0.68, float: 0.03, energy: 0.74 },
      },
      ssj3: {
        name: 'Super Saiyan 3',
        dot: '#ffe97a',
        colors: ['#ffe97a', '#fffbe0', '#fff6b8'],
        hair: { base: '#e6b819', highlight: '#fff08f', shadow: '#9a6a00' }, // intensified
        eye: '#2aa86f',
        aura: { color: '#ffe97a', color2: '#fffbe6', glow: 'rgba(255,240,150,.76)', scale: 1.26, opacity: 0.58 },
        hairPose: { lift: 0.52, spread: 0.18, flow: 0.08, rigidity: 0.5, float: 0.06, energy: 1.0 },
      },
      god: {
        name: 'Super Saiyan God',
        dot: '#ff4d6d',
        colors: ['#ff4d6d', '#ff8fa3', '#ffd1dc'],
        hair: { base: '#7a2338', highlight: '#b54563', shadow: '#4a1220' }, // evolved hue
        eye: '#b86a7a',
        aura: { color: '#ff4d6d', color2: '#ffd1dc', glow: 'rgba(255,77,109,.56)', scale: 1.06, opacity: 0.44 },
        hairPose: { lift: 0.1, spread: 0.04, flow: 0.05, rigidity: 0.3, float: 0.16, energy: 0.5 },
      },
      blue: {
        name: 'Super Saiyan Blue',
        dot: '#3ecbff',
        colors: ['#3ecbff', '#8fe7ff', '#d7f6ff'],
        hair: { base: '#146f9d', highlight: '#57cfff', shadow: '#0a3c58' },
        eye: '#2f7de1',
        aura: { color: '#3ecbff', color2: '#d7f6ff', glow: 'rgba(62,203,255,.62)', scale: 1.12, opacity: 0.48 },
        hairPose: { lift: 0.24, spread: 0.07, flow: 0.06, rigidity: 0.44, float: 0.14, energy: 0.58 },
      },
      ui: {
        name: 'Ultra Instinct',
        dot: '#e8f6ff',
        colors: ['#ffffff', '#e6eef8', '#dbe6f5'],
        hair: { base: '#dfeaf7', highlight: '#ffffff', shadow: '#9fb4c9' },
        eye: '#aebfce',
        aura: { color: '#e6f2ff', color2: '#ffffff', glow: 'rgba(210,235,255,.7)', scale: 1.14, opacity: 0.46 },
        hairPose: { lift: 0.18, spread: 0.05, flow: 0.04, rigidity: 0.24, float: 0.22, energy: 0.52 },
      },
    },
  };

  const formOrder = ['base', 'ssj', 'ssj2', 'ssj3', 'god', 'blue', 'ui'];
  const forms = formOrder.map(id => {
    const p = CHARACTER_CONFIG.formProfiles[id];
    return { id, name: p.name, colors: p.colors, dot: p.dot };
  });

  // Heliocentric solar system (visually compressed, solar-system feel). Used by the 3D view, the radar and the 2D fallback.
  // - Every planet has its own ellipse with the sun at one focus.
  // - Eccentricities are small enough, and the gaps wide enough, that paths (plus rings and moons) never cross.
  // - Inner orbits move faster (Kepler's 3rd law): T^2 ~ a^3 => omega = sqrt(mu / a^3).
  const SOLAR_MU = 210000; // gravitational parameter (map units^3 / s^2): about 110 s per orbit innermost, 17 min outermost
  const SOLAR_ORBIT = (() => {
    const orbits = [
      { a: 400, e: 0.06, peri: 0.6 },
      { a: 620, e: 0.05, peri: 2.4 },
      { a: 850, e: 0.045, peri: 4.1 },
      { a: 1090, e: 0.05, peri: 5.4 },
      { a: 1410, e: 0.03, peri: 1.5 },
      { a: 1770, e: 0.04, peri: 3.3 },
    ];
    return (n) => {
      const { a, e, peri } = orbits[n] || { a: 400 + n * 280, e: 0, peri: 0 };
      return { a, e, peri, omega: Math.sqrt(SOLAR_MU / (a * a * a)) };
    };
  })();
  const orbitOf = (n) => SOLAR_ORBIT(n);

  // Innovation Prime sites still being built. Set active: true to bring a parked site back: its card, its display
  // and its place on the planet (space/innovation-layout.js) all follow from this list.
  const FUTURE_FACILITIES = [
    { id: 'cloud-station', name: 'CLOUD STATION', icon: '☁️', purpose: 'Future Cloud Engineering Projects', active: false },
    { id: 'devops-outpost', name: 'DEVOPS OUTPOST', icon: '🛰', purpose: 'DevOps and Automation Projects', active: false },
    { id: 'automation-lab', name: 'AUTOMATION LABS', icon: '🤖', purpose: 'Tools, Scripts, and Workflow Automation', active: true },
  ];
  const futureFacilitiesHTML = () => FUTURE_FACILITIES.filter((f) => f.active).map((f) => `
                <article class="facility under-construction" data-facility="${f.id}" role="listitem" aria-disabled="true">
                  <div class="facility-head static">
                    <span class="facility-icon" aria-hidden="true">${f.icon}</span>
                    <span class="facility-heading">
                      <span class="facility-name">${f.name}</span>
                      <span class="facility-status under-construction">Status: Under Construction</span>
                    </span>
                  </div>
                  <p class="facility-label">Purpose</p>
                  <p class="facility-summary">${f.purpose}</p>
                </article>`).join('');

  const locations = [
    {
      id: 'about',
      title: 'Origin Prime',
      destLabel: 'Origin Prime',
      destSub: 'About Me',
      icon: '🌎',
      radarCode: 'OP',
      subtitle: `${PROFILE.title} · Explorer Profile`,
      navLabel: 'Origin Prime',
      mapLabel: 'Origin Prime',
      category: 'About Me',
      kicker: 'Explorer Profile',
      cx: SUN.x, cy: SUN.y,
      orbitA: orbitOf(0).a, orbitE: orbitOf(0).e, periapsis: orbitOf(0).peri, orbitSpeed: orbitOf(0).omega,
      angle: 0.8, orbitIndex: 0,
      size: 78, depth: 1.0, rotDuration: 48, floatDelay: 0,
      content: profilePanelHTML(),
    },
    {
      id: 'skills',
      title: 'Tech Nexus',
      destLabel: 'Tech Nexus',
      destSub: 'Skills',
      icon: '🛠',
      radarCode: 'TN',
      subtitle: 'Capabilities and tools',
      navLabel: 'Tech Nexus',
      mapLabel: 'Tech Nexus',
      category: 'Skills',
      kicker: 'Tech Nexus · Capability Scan',
      cx: SUN.x, cy: SUN.y,
      orbitA: orbitOf(1).a, orbitE: orbitOf(1).e, periapsis: orbitOf(1).peri, orbitSpeed: orbitOf(1).omega,
      angle: 2.1, orbitIndex: 1,
      size: 96, depth: 0.96, rotDuration: 58, floatDelay: 0.3,
      content: `
        <p>Every project, challenge, and learning experience has contributed to the skills I continue to build as a developer.</p>
        <p>My focus is creating reliable software solutions while continuously expanding my knowledge of modern technologies and engineering practices.</p>

        <div class="skill-groups">
          <section class="skill-group">
            <h3>Software Development</h3>
            <ul class="skill-grid">
              <li><span aria-hidden="true">⚙️</span>Java</li>
              <li><span aria-hidden="true">⚙️</span>Object-Oriented Programming (OOP)</li>
              <li><span aria-hidden="true">⚙️</span>API Design</li>
              <li><span aria-hidden="true">⚙️</span>Code Review</li>
              <li><span aria-hidden="true">⚙️</span>Unit Testing</li>
              <li><span aria-hidden="true">⚙️</span>Agile Methodology</li>
            </ul>
          </section>

          <section class="skill-group">
            <h3>Data &amp; Reporting</h3>
            <ul class="skill-grid">
              <li><span aria-hidden="true">📊</span>Power BI</li>
              <li><span aria-hidden="true">📊</span>Tableau</li>
              <li><span aria-hidden="true">📊</span>Microsoft Excel</li>
              <li><span aria-hidden="true">📊</span>Data Reporting</li>
              <li><span aria-hidden="true">📊</span>Data Management</li>
            </ul>
          </section>

          <section class="skill-group">
            <h3>Technical Foundations</h3>
            <ul class="skill-grid">
              <li><span aria-hidden="true">🔹</span>Problem Solving</li>
              <li><span aria-hidden="true">🔹</span>Software Design</li>
              <li><span aria-hidden="true">🔹</span>System Analysis</li>
              <li><span aria-hidden="true">🔹</span>Workflow Optimization</li>
              <li><span aria-hidden="true">🔹</span>Technical Documentation</li>
            </ul>
          </section>

          <section class="skill-group">
            <h3>Professional Skills</h3>
            <ul class="skill-grid">
              <li><span aria-hidden="true">⭐</span>Leadership</li>
              <li><span aria-hidden="true">⭐</span>Team Collaboration</li>
              <li><span aria-hidden="true">⭐</span>Time Management</li>
              <li><span aria-hidden="true">⭐</span>Communication Strategy</li>
              <li><span aria-hidden="true">⭐</span>Customer Service</li>
            </ul>
          </section>

          <section class="skill-group">
            <h3>Languages</h3>
            <ul class="skill-grid">
              <li><span aria-hidden="true">🌎</span>English</li>
              <li><span aria-hidden="true">🌎</span>Kinyarwanda</li>
            </ul>
          </section>
        </div>

        <div class="skill-training">
          <p class="skill-training-kicker">Current Training</p>
          <p class="skill-training-title">Year Up United</p>
          <p class="skill-training-path">Software Application Development</p>
          <p class="skill-training-kicker">Current areas of growth</p>
          <ul class="skill-grid skill-grid-growth">
            <li><span aria-hidden="true">🚀</span>Advanced Java Development</li>
            <li><span aria-hidden="true">🚀</span>DevOps Practices</li>
            <li><span aria-hidden="true">🚀</span>Cloud Technologies</li>
            <li><span aria-hidden="true">🚀</span>Software Engineering Principles</li>
            <li><span aria-hidden="true">🚀</span>Building Real-World Applications</li>
          </ul>
        </div>

        <p class="panel-note">Knowledge is not a destination. Every project is another opportunity to learn, improve, and build better solutions.</p>
      `,
    },
    {
      id: 'projects',
      title: 'Innovation Prime',
      destLabel: 'Innovation Prime',
      destSub: 'Projects',
      icon: '🚀',
      radarCode: 'IP',
      subtitle: 'Project Archive',
      navLabel: 'Innovation Prime',
      mapLabel: 'Innovation Prime',
      category: 'Projects',
      kicker: 'Project Archive',
      cx: SUN.x, cy: SUN.y,
      orbitA: orbitOf(2).a, orbitE: orbitOf(2).e, periapsis: orbitOf(2).peri, orbitSpeed: orbitOf(2).omega,
      angle: 4.0, orbitIndex: 2,
      size: 156, depth: 1.02, rotDuration: 84, floatDelay: 0.6,
      content: `
        <section class="innovation-prime" aria-label="Innovation Prime project archive">
          <header class="ip-overview">
            <p class="ip-welcome">Welcome to Innovation Prime.</p>
            <p>This planet serves as the central hub for the software solutions, technical challenges, and engineering projects I have built throughout my development journey.</p>
            <p>Every project represents an opportunity to solve problems, strengthen technical skills, and transform ideas into working solutions.</p>
            <p>Explore the facilities below to discover the technologies, systems, and applications I have created.</p>
            <blockquote class="ip-quote">“Code is more than syntax. It is the process of transforming ideas into solutions.”</blockquote>
          </header>

          <div class="ip-city" role="list" aria-label="Project facilities">
            <article class="facility operational" data-facility="ledger-city" role="listitem">
              <button type="button" class="facility-head" aria-expanded="false" aria-controls="facility-ledger-city">
                <span class="facility-icon" aria-hidden="true">🏙</span>
                <span class="facility-heading">
                  <span class="facility-name">LEDGER CITY</span>
                  <span class="facility-project">Financial Ledger Management System</span>
                </span>
                <span class="facility-meta">
                  <span class="facility-status operational">Status: Operational</span>
                  <span class="facility-tech">Technology: Java</span>
                </span>
              </button>
              <p class="facility-summary">A financial management application for recording, organizing, searching, and reporting transaction data.</p>
              <div class="facility-body" id="facility-ledger-city" hidden>
                <p class="facility-label">Mission Objective</p>
                <p>Build a financial management application capable of recording, organizing, searching, and reporting transaction data.</p>

                <p class="facility-label">Features</p>
                <ul class="facility-list feature-list">
                  <li>\u2705 Transaction Tracking</li>
                  <li>\u2705 Deposit Management</li>
                  <li>\u2705 Payment Management</li>
                  <li>\u2705 Vendor Search</li>
                  <li>\u2705 Date Range Search</li>
                  <li>\u2705 Custom Search Filtering</li>
                  <li>\u2705 Monthly Reporting</li>
                  <li>\u2705 Yearly Reporting</li>
                </ul>

                <p class="facility-label">Challenges Solved</p>
                <ul class="facility-list">
                  <li>Multi-criteria searching</li>
                  <li>Vendor filtering</li>
                  <li>Date range validation</li>
                  <li>Dynamic search logic</li>
                  <li>Transaction categorization</li>
                  <li>Financial reporting systems</li>
                </ul>

                <p class="facility-label">Skills Demonstrated</p>
                <ul class="facility-list">
                  <li>Java Development</li>
                  <li>Object-Oriented Programming</li>
                  <li>File Management</li>
                  <li>Search Algorithms</li>
                  <li>Data Filtering</li>
                  <li>Software Design</li>
                  <li>Problem Solving</li>
                </ul>

                <div class="cta-row">
                  <a class="btn" href="https://github.com/Glo2323/accounting-ledger" target="_blank" rel="noopener noreferrer">View Project</a>
                </div>
              </div>
            </article>

            <article class="facility operational" data-facility="transfer-station" role="listitem">
              <button type="button" class="facility-head" aria-expanded="false" aria-controls="facility-transfer-station">
                <span class="facility-icon" aria-hidden="true">🚆</span>
                <span class="facility-heading">
                  <span class="facility-name">TRANSFER STATION</span>
                  <span class="facility-project">Quick &amp; Easy File Transfer System</span>
                </span>
                <span class="facility-meta">
                  <span class="facility-status operational">Status: Operational</span>
                  <span class="facility-tech">Technology: Flutter</span>
                </span>
              </button>
              <p class="facility-summary">A streamlined application for transferring files quickly and efficiently with a user-friendly experience.</p>
              <div class="facility-body" id="facility-transfer-station" hidden>
                <p class="facility-label">Mission Objective</p>
                <p>Build an application that enables users to transfer files quickly and efficiently through a streamlined and user-friendly experience.</p>

                <p class="facility-label">Features</p>
                <ul class="facility-list feature-list">
                  <li>\u2705 File Transfer Operations</li>
                  <li>\u2705 File Selection</li>
                  <li>\u2705 Streamlined User Workflow</li>
                  <li>\u2705 File Handling</li>
                  <li>\u2705 Transfer Management</li>
                  <li>\u2705 User-Friendly Interface</li>
                </ul>

                <p class="facility-label">Skills Demonstrated</p>
                <ul class="facility-list">
                  <li>Flutter Development</li>
                  <li>Application Design</li>
                  <li>File Management</li>
                  <li>User Experience Design</li>
                  <li>Problem Solving</li>
                  <li>Software Architecture</li>
                </ul>

                <p class="facility-label">Project Impact</p>
                <p>This project demonstrates the ability to build practical solutions that simplify the movement of data while maintaining ease of use for end users.</p>

                <div class="cta-row">
                  <a class="btn" href="https://github.com/Glo2323/Flutter-app-quick-and-easy-transfer" target="_blank" rel="noopener noreferrer">View Project</a>
                </div>
              </div>
            </article>

            <section class="ip-future" aria-label="Future development area">
              <h3 class="ip-section-title">Future Development Area</h3>
              <p class="ip-section-note">This site is still being built and will open as its projects are completed.</p>

              <div class="future-grid">
                ${futureFacilitiesHTML()}
              </div>
            </section>
          </div>
        </section>
      `,
    },    {
      id: 'learning',
      title: 'Training Grounds',
      destLabel: 'Training Grounds',
      destSub: 'Learning Journey',
      icon: '📈',
      radarCode: 'TG',
      subtitle: 'Growth and exploration',
      navLabel: 'Training Grounds',
      mapLabel: 'Training Grounds',
      category: 'Learning Journey',
      kicker: 'Training Grounds · Growth Log',
      cx: SUN.x, cy: SUN.y,
      orbitA: orbitOf(3).a, orbitE: orbitOf(3).e, periapsis: orbitOf(3).peri, orbitSpeed: orbitOf(3).omega,
      angle: 5.2, orbitIndex: 3,
      size: 92, depth: 0.93, rotDuration: 52, floatDelay: 0.9,
      content: `
        <div class="timeline">
          <div class="timeline-item">
            <strong>Year Up United — Certificate, Software Application Development</strong>
            <span class="timeline-meta">Dallas, TX · Sep 2026 – July 2027</span>
            <p>Intensive career development program focused on professional skills, technical training, and corporate internship experience.</p>
          </div>
        </div>
        <p class="panel-note">Coursework: Software Application, Java Focus, Communication Strategy, Data Management, and Data Reporting (Tableau, Power BI, Excel).</p>
      `,
    },
    {
      id: 'leadership',
      title: 'Leadership Core',
      destLabel: 'Leadership Core',
      destSub: 'Leadership Experience',
      icon: '👑',
      radarCode: 'LC',
      subtitle: 'Leadership experience',
      navLabel: 'Leadership Core',
      mapLabel: 'Leadership Core',
      category: 'Leadership Experience',
      kicker: 'Leadership Core · Command Log',
      cx: SUN.x, cy: SUN.y,
      orbitA: orbitOf(4).a, orbitE: orbitOf(4).e, periapsis: orbitOf(4).peri, orbitSpeed: orbitOf(4).omega,
      angle: 3.0, orbitIndex: 4,
      size: 110, depth: 0.94, rotDuration: 68, floatDelay: 1.0,
      content: `
        <p>Leadership experience forged in high-volume, fast-paced service environments.</p>
        <div class="timeline">
          <div class="timeline-item">
            <strong>AMC Highland Village 12 — Manager</strong>
            <span class="timeline-meta">Highland Village, TX · Dec. 2023 – Oct. 2023</span>
            <ul>
              <li>Delivered service to over 20,000 guests per month, driving throughput and coverage across shifts and venue areas.</li>
              <li>Coordinated shift operations across 120 staff per month and earned promotion into broader operational scope and staff leadership.</li>
              <li>Operated POS, inventory, scheduling, and movie operating systems to improve accuracy and shift efficiency.</li>
            </ul>
          </div>
          <div class="timeline-item">
            <strong>Take 5 Carwash — Team Lead</strong>
            <span class="timeline-meta">McKinney, TX · Aug. 2021 – Aug. 2023</span>
            <ul>
              <li>Led 20 staff members per month across shift operations and core team workflows.</li>
              <li>Improved task organization and output quality for project delivery at a high-volume automotive services site.</li>
              <li>Operated POS, radio headset, and wash tunnel controls to process transactions and coordinate crews.</li>
            </ul>
          </div>
          <div class="timeline-item">
            <strong>Kroger — Front End Attendant</strong>
            <span class="timeline-meta">McKinney, TX · June 2021 – Aug. 2021</span>
            <ul>
              <li>Supported front-end customer service across 4,000 transactions per month.</li>
              <li>Processed over 3,000 transactions per month with faster throughput and improved service speed.</li>
              <li>Collaborated with over 160 staff members per month on front-end shifts.</li>
            </ul>
          </div>
        </div>
      `,
    },
    {
      id: 'career',
      title: 'Career Mission',
      destLabel: 'Career Mission',
      destSub: 'Career Goals',
      icon: '🎯',
      radarCode: 'CM',
      subtitle: 'Career goals',
      navLabel: 'Career Mission',
      mapLabel: 'Career Mission',
      category: 'Career Goals',
      kicker: 'Career Mission · Flight Plan',
      cx: SUN.x, cy: SUN.y,
      orbitA: orbitOf(5).a, orbitE: orbitOf(5).e, periapsis: orbitOf(5).peri, orbitSpeed: orbitOf(5).omega,
      angle: 1.4, orbitIndex: 5,
      size: 124, depth: 0.98, rotDuration: 72, floatDelay: 1.2,
      content: `
        <p>Career Mission is charting the next phase: growing as a software developer with a focus on Java, DevOps, and creative problem solving.</p>
        <div class="card-grid">
          <div class="card"><h3>Target Role</h3><p>Software Developer with a DevOps mindset and a focus on reliable delivery.</p></div>
          <div class="card"><h3>Focus Areas</h3><p>Java, API design, unit testing, code review, agile delivery, and operational excellence.</p></div>
          <div class="card"><h3>Next Milestone</h3><p>Year Up United — Software Application Development (Sep 2026 – July 2027).</p></div>
        </div>
        <p>Open to teams where software engineering and operations intersect. Connect through LinkedIn or explore the repository network.</p>
        <div class="cta-row">
          <a class="btn" href="${PROFILE.linkedin}" target="_blank" rel="noopener noreferrer">Professional Network Profile ↗</a>
          <a class="btn secondary" href="${PROFILE.github}" target="_blank" rel="noopener noreferrer">GitHub Repository Network ↗</a>
        </div>
      `,
    },
  ];

  const state = {
    char: { ...START_POS },
    camera: { ...START_POS },
    cameraTarget: { ...START_POS },
    charTilt: 0,
    visited: new Set(),
    currentLocationId: null,
    selectedFormId: 'base',
    traveling: false,
    travel: null,
    arrival: null,
    anchor: null, // { planetId, offsetX, offsetY } when character is attached to a planet
    cameraZoom: 1,
    focusZoom: 1.12,
    baseZoom: 1,
    introCam: null, // { start, dur, fromZoom, toZoom, fromX, fromY } — opening approach to Origin Prime
    introOffsetX: 0,
    introOffsetY: 0,
    particles: [],
    lastTime: performance.now(),
    scale: 1,
    dt: 0.016,
    hyperspace: 0,
    charge: 0,
    _lastCameraLog: 0,
    mode: 'explore', // 'explore' | 'galaxy' | 'transition'
    view: { x: START_POS.x, y: START_POS.y, zoom: 1 },
    viewTarget: { x: START_POS.x, y: START_POS.y, zoom: 1 },
    viewVel: { x: 0, y: 0, zoom: 0 },
    galaxyDrag: null,
    galaxyFree: false,
    overviewTargetId: null,
    targetLocationId: null, // scouter-locked destination (highlight + route line)
    missionStatus: 'Exploring Galaxy',
    missionTone: 'normal',
    _missionTimer: null,
    _lastRadarDraw: 0,
    pendingTravel: null,
    // avatar/animation state
    speedIntensity: 0,
    expression: 'neutral',
    arrivalPoseUntil: 0,
    transformSeq: null, // { from, to, start, dur }
    ssj2: { bolts: [], t: 0 },
    avatar: {
      lift: 0, sway: 0, flow: 0, energy: 0.1, float: 0,
      vLift: 0, vSway: 0, vFlow: 0,
      eyeGlow: 0.1,
      time: 0,
    },
  };

  // 3D space view (space/). Null until it has started; the 2D world below remains as the no-WebGL fallback.
  let space = null;
  let spaceHud = null;
  let spaceControls = null;

  function resizeCanvas() {
    if (space) return;
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    canvas.width = WORLD_W * dpr;
    canvas.height = WORLD_H * dpr;
    canvas.style.width = WORLD_W + 'px';
    canvas.style.height = WORLD_H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function resizeStarCanvas() {
    if (!starCanvas || !starCtx) return;
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const w = Math.max(1, viewport.clientWidth);
    const h = Math.max(1, viewport.clientHeight);
    starCanvas.width = Math.floor(w * dpr);
    starCanvas.height = Math.floor(h * dpr);
    starCanvas.style.width = w + 'px';
    starCanvas.style.height = h + 'px';
    starCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    starCanvasW = w;
    starCanvasH = h;
    initStars(w, h);
  }

  function initStars(w, h) {
    const area = w * h;
    const palettes = [
      [255, 255, 255],
      [210, 230, 255],
      [255, 244, 220],
      [190, 210, 255],
    ];
    const layerDefs = [
      { factor: 0.006, count: Math.min(140, Math.round(area / 13000)), r: [0.35, 1.0], a: [0.18, 0.45], tw: [0.06, 0.18], sp: [0.15, 0.5] },
      { factor: 0.012, count: Math.min(120, Math.round(area / 15000)), r: [0.55, 1.4], a: [0.28, 0.6], tw: [0.08, 0.22], sp: [0.2, 0.7] },
      { factor: 0.02, count: Math.min(80, Math.round(area / 20000)), r: [0.8, 1.9], a: [0.35, 0.75], tw: [0.1, 0.28], sp: [0.25, 0.9] },
    ];
    starLayers = layerDefs.map(def => {
      const stars = [];
      for (let i = 0; i < def.count; i++) {
        const c = palettes[Math.floor(Math.random() * palettes.length)];
        const tint = 0.85 + Math.random() * 0.15;
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: def.r[0] + Math.random() * (def.r[1] - def.r[0]),
          baseA: def.a[0] + Math.random() * (def.a[1] - def.a[0]),
          twinkleAmp: def.tw[0] + Math.random() * (def.tw[1] - def.tw[0]),
          twinkleSpeed: def.sp[0] + Math.random() * (def.sp[1] - def.sp[0]),
          phase: Math.random() * Math.PI * 2,
          color: `rgb(${Math.round(c[0] * tint)},${Math.round(c[1] * tint)},${Math.round(c[2] * tint)})`,
        });
      }
      return { factor: def.factor, stars };
    });
  }

  function updateNebulaParallax() {
    const cx = state.camera.x;
    const cy = state.camera.y;
    const hs = state.hyperspace || 0;
    for (const n of nebulaEls) {
      if (!n.el) continue;
      const boost = 1 + hs * 0.7;
      const tx = -cx * n.factor * boost;
      const ty = -cy * n.factor * boost;
      n.el.style.transform = n.base ? `translate3d(${tx}px, ${ty}px) ${n.base}` : `translate3d(${tx}px, ${ty}px)`;
    }
  }

  function drawStars(now) {
    if (!starCtx || !starCanvasW || !starCanvasH) return;
    const w = starCanvasW;
    const h = starCanvasH;
    starCtx.clearRect(0, 0, w, h);
    const t = now * 0.001;
    const hs = state.hyperspace || 0;
    const tr = state.travel;
    const streaking = hs > 0.02 && tr && (tr.phase === 'launch' || tr.phase === 'cruise' || tr.phase === 'exit');
    const snx = streaking ? -tr.nx : 0;
    const sny = streaking ? -tr.ny : 0;

    for (const layer of starLayers) {
      const boost = 1 + hs * (0.4 + layer.factor * 20);
      let ox = (-state.camera.x * layer.factor * boost) % w;
      let oy = (-state.camera.y * layer.factor * boost) % h;
      if (ox < 0) ox += w;
      if (oy < 0) oy += h;
      for (let i = 0; i < layer.stars.length; i++) {
        const s = layer.stars[i];
        let a = prefersReducedMotion() ? s.baseA : s.baseA + Math.sin(t * s.twinkleSpeed + s.phase) * s.twinkleAmp;
        if (streaking) a = Math.min(1, a + hs * 0.25);
        if (a < 0.05) a = 0.05; else if (a > 1) a = 1;
        let x = s.x + ox; if (x >= w) x -= w;
        let y = s.y + oy; if (y >= h) y -= h;

        starCtx.globalAlpha = a;
        starCtx.fillStyle = s.color;
        starCtx.strokeStyle = s.color;
        if (streaking) {
          const len = (4 + layer.factor * 520) * hs * (0.7 + (i % 5) * 0.08);
          const lw = s.r * (0.7 + hs * 0.5);
          starCtx.lineWidth = lw;
          starCtx.lineCap = 'round';
          starCtx.beginPath();
          starCtx.moveTo(x, y);
          starCtx.lineTo(x + snx * len, y + sny * len);
          starCtx.stroke();
        } else {
          starCtx.beginPath();
          starCtx.arc(x, y, s.r, 0, Math.PI * 2);
          starCtx.fill();
        }
      }
    }

    // hyperspace center glow / corridor hint (screen-space, character-centered)
    if (hs > 0.01) {
      const cx = w / 2, cy = h / 2;
      const colors = formPalette(state.selectedFormId);
      const grad = starCtx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.45);
      grad.addColorStop(0, colors[0] || '#ffffff');
      grad.addColorStop(0.35, colors[1] || colors[0] || '#ffffff');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      starCtx.globalAlpha = hs * 0.08;
      starCtx.fillStyle = grad;
      starCtx.fillRect(0, 0, w, h);
    }

    starCtx.globalAlpha = 1;
    starCtx.lineCap = 'butt';
  }

  function getForm(id) {
    return forms.find(f => f.id === id) || forms[0];
  }

  function currentForm() {
    return getForm(state.selectedFormId);
  }

  function getFormProfile(id) {
    return CHARACTER_CONFIG.formProfiles[id || state.selectedFormId] || CHARACTER_CONFIG.formProfiles.base;
  }

  function formPalette(id) {
    const p = getFormProfile(id);
    return (p && p.colors) || ['#ffffff', '#eef6ff', '#d9e9ff'];
  }

  function applyCharacterConfig() {
    const root = document.documentElement;
    const c = CHARACTER_CONFIG;
    root.style.setProperty('--skin-tone', c.skinTone);
    root.style.setProperty('--skin-highlight', c.skinHighlight);
    root.style.setProperty('--skin-shadow', c.skinShadow);
    root.style.setProperty('--lip-tone', c.lip);
    root.style.setProperty('--eye-color', c.eyeColor);
    root.style.setProperty('--outfit-shirt', c.outfit.shirt);
    root.style.setProperty('--outfit-gi', c.outfit.gi);
    root.style.setProperty('--outfit-gi-highlight', c.outfit.giHighlight);
    root.style.setProperty('--outfit-gi-shadow', c.outfit.giShadow);
    root.style.setProperty('--outfit-sash', c.outfit.sash);
    root.style.setProperty('--outfit-sash-light', c.outfit.sashLight);
    root.style.setProperty('--outfit-sash-shadow', c.outfit.sashShadow);
    root.style.setProperty('--outfit-pants', c.outfit.pants);
    root.style.setProperty('--outfit-sole', c.outfit.sole);
    root.style.setProperty('--outfit-potara', c.outfit.potara);
    root.style.setProperty('--outfit-gold', c.outfit.gold);
    root.style.setProperty('--outfit-ring', c.outfit.ring);
    root.style.setProperty('--outfit-boots', c.outfit.boots);
    root.style.setProperty('--outfit-boots-light', c.outfit.bootsLight);
    // base hair colors (form profile may override per transformation)
    root.style.setProperty('--hair-color', c.hair.base);
    root.style.setProperty('--hair-highlight', c.hair.highlight || c.hair.base);
    root.style.setProperty('--hair-shadow', c.hair.shadow || c.hair.base);
    if (character) {
      character.dataset.hairStyle = c.hair.style || 'spiky';
      character.dataset.hairLength = c.hair.length || 'medium';
    }
  }

  function applyFormVisualProfile(formId) {
    const p = getFormProfile(formId);
    const root = document.documentElement;
    if (!p) return;
    const hair = p.hair || CHARACTER_CONFIG.hair;
    const aura = p.aura || {};
    root.style.setProperty('--hair-color', hair.base);
    root.style.setProperty('--hair-highlight', hair.highlight || hair.base);
    root.style.setProperty('--hair-shadow', hair.shadow || hair.base);
    root.style.setProperty('--eye-color', p.eye || CHARACTER_CONFIG.eyeColor);
    if (aura.color) root.style.setProperty('--form-color', aura.color);
    if (aura.color2) root.style.setProperty('--form-color-2', aura.color2);
    if (aura.glow) root.style.setProperty('--form-glow', aura.glow);
    if (aura.scale != null) root.style.setProperty('--aura-scale', String(aura.scale));
    if (aura.opacity != null) root.style.setProperty('--aura-opacity', String(aura.opacity));
    if (space) space.applyForm(p, formId);
  }

  function setActiveForm(formId, opts = {}) {
    const form = getForm(formId);
    const prev = state.selectedFormId;
    state.selectedFormId = form.id;
    document.body.dataset.form = form.id;
    if (formNameEl) formNameEl.textContent = form.name;
    if (scouterForm) scouterForm.textContent = form.name;
    if (transformBody) {
      transformBody.querySelectorAll('.tf-btn').forEach(btn => {
        const on = btn.dataset.form === form.id;
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    // update visual profile now (hair color updates mid/at activation of transformation sequence)
    if (!opts.deferVisuals) applyFormVisualProfile(form.id);
    return prev !== form.id;
  }

  function startTransformationSequence(formId) {
    const to = getForm(formId).id;
    if (space) {
      // 3D view: the director in space/powerup.js runs the timeline and reports back through spaceEvents.power
      if (state.transformSeq && state.transformSeq.to === to) return;
      space.transform(to, getFormProfile(to));
      return;
    }
    if (state.transformSeq && state.transformSeq.to === to) return;
    const from = state.selectedFormId;
    state.transformSeq = {
      from,
      to,
      start: performance.now(),
      dur: 900,
      colorApplied: false,
      activated: false,
    };
    // anticipation: aura expands & energy gathers, hair begins rising
    triggerEnergyBurst();
    state.expression = 'intense';
  }

  function updateTransformationSequence(now) {
    const seq = state.transformSeq;
    if (!seq || seq.directed) return;
    const t = clamp((now - seq.start) / seq.dur, 0, 1);
    // 1. aura expands / 2. energy gathers / 3. hair rises -> driven by avatar targets using seq progress
    // 4. hair color updates
    if (!seq.colorApplied && t >= 0.45) {
      applyFormVisualProfile(seq.to);
      seq.colorApplied = true;
    }
    // 5. new form activates
    if (!seq.activated && t >= 0.55) {
      setActiveForm(seq.to, { deferVisuals: true }); // visuals already applied
      spawnBurst(state.char.x, state.char.y, seq.to, 28);
      seq.activated = true;
    }
    // 6. settle into energized state (targets ease back to form pose after t=1)
    if (t >= 1) {
      state.transformSeq = null;
    }
  }

  function setForm(formId, opts = {}) {
    const to = getForm(formId).id;
    if (opts.silent || opts.instant) {
      setActiveForm(to);
      applyFormVisualProfile(to);
      return;
    }
    if (to === state.selectedFormId && !state.transformSeq) {
      // small feedback re-transform
      triggerEnergyBurst();
      if (space) { space.burst(formPalette(to)); space.power.pulse(getFormProfile(to)); return; }
      spawnBurst(state.char.x, state.char.y, to, 18);
      return;
    }
    startTransformationSequence(to);
  }

  function worldToCameraTransform() {
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    const baseScale = getBaseScale();
    const dt = state.dt || 0.016;

    if (state.mode === 'explore') {
      // Single source of truth: visible viewport always derives from character location (character stays centered)
      state.cameraTarget.x = state.char.x;
      state.cameraTarget.y = state.char.y;
      state.camera.x = state.cameraTarget.x + (state.introOffsetX || 0);
      state.camera.y = state.cameraTarget.y + (state.introOffsetY || 0);
      state.view.x = state.camera.x;
      state.view.y = state.camera.y;
      state.view.zoom = state.cameraZoom || 1;
    } else {
      // Galaxy overview / cinematic transitions: smoothly interpolate view
      if (state.mode === 'transition' && state.transitionTo === 'explore') {
        // keep target tracking character during zoom-in for smooth re-centering
        state.viewTarget.x = state.char.x;
        state.viewTarget.y = state.char.y;
      } else if (state.mode === 'galaxy' && !state.galaxyFree && !state.galaxyDrag) {
        const ov = getOverviewView();
        state.viewTarget.x = ov.x;
        state.viewTarget.y = ov.y;
        state.viewTarget.zoom = ov.zoom;
      }
      if (state.mode === 'galaxy' && state.galaxyDrag) {
        // direct control while dragging for responsive "slide around"
        state.view.x = state.viewTarget.x;
        state.view.y = state.viewTarget.y;
        state.view.zoom = state.viewTarget.zoom;
      } else {
        // Zooming back to the explorer: track the (moving) anchored character tightly so the
        // transition can actually settle; a slow follow lags behind fast inner orbits forever.
        const smoothTime = (state.mode === 'transition' && state.transitionTo === 'explore') ? 0.08 : 0.22;
        state.view.x = approach(state.view.x, state.viewTarget.x, dt, smoothTime);
        state.view.y = approach(state.view.y, state.viewTarget.y, dt, smoothTime);
        state.view.zoom = approach(state.view.zoom, state.viewTarget.zoom, dt, smoothTime);
      }

      state.camera.x = state.view.x;
      state.camera.y = state.view.y;
      state.cameraTarget.x = state.viewTarget.x;
      state.cameraTarget.y = state.viewTarget.y;

      if (state.mode === 'transition') {
        const dx = state.view.x - state.viewTarget.x;
        const dy = state.view.y - state.viewTarget.y;
        const dz = state.view.zoom - state.viewTarget.zoom;
        const dist = Math.hypot(dx, dy);
        const distLimit = state.transitionTo === 'explore' ? 44 : 6;
        if (dist < distLimit && Math.abs(dz) < 0.01) {
          if (state.transitionTo === 'explore') {
            // Snap the tiny remaining follow lag before handing control back to explore camera
            state.view.x = state.viewTarget.x;
            state.view.y = state.viewTarget.y;
            state.view.zoom = state.viewTarget.zoom;
          }
          completeTransition();
        }
      }
    }

    const scale = baseScale * (state.cameraZoom && state.mode === 'explore' ? state.cameraZoom : state.view.zoom);
    state.scale = scale;
    const tx = vw / 2 - state.camera.x * scale;
    const ty = vh / 2 - state.camera.y * scale;
    world.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
    return { tx, ty, scale, vw, vh };
  }

  function fitCameraZoom(boxW, boxH, pad = 0.92) {
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    const baseScale = getBaseScale();
    return Math.min(vw / (Math.max(1, boxW) * baseScale), vh / (Math.max(1, boxH) * baseScale)) * pad;
  }

  function getBaseScale() {
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    return Math.max(0.55, Math.min(1.05, Math.min(vw / 1100, vh / 800)));
  }

  function getOverviewView() {
    const pad = 280;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    // Frame the full heliocentric system (sun + every orbital path).
    const points = [
      { x: SUN.x - SUN.r * 2.4, y: SUN.y - SUN.r * 2.4 },
      { x: SUN.x + SUN.r * 2.4, y: SUN.y + SUN.r * 2.4 }
    ];
    for (const loc of locations) {
      const a = loc.orbitA || loc.orbitRadius || 0;
      const e = loc.orbitE || 0;
      // Conservative extents: max distance from sun is a*(1+e), covers rotated ellipses too.
      const rMax = a * (1 + e);
      points.push({ x: SUN.x - rMax, y: SUN.y - rMax }, { x: SUN.x + rMax, y: SUN.y + rMax });
      points.push({ x: loc.x, y: loc.y });
    }
    for (const p of points) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
    minX -= pad; minY -= pad; maxX += pad; maxY += pad;
    const boxW = Math.max(1, maxX - minX);
    const boxH = Math.max(1, maxY - minY);
    const fit = fitCameraZoom(boxW, boxH, 0.96);
    const z = clamp(fit, 0.2, 1.05);
    return { x: (minX + maxX) / 2, y: (minY + maxY) / 2, zoom: z };
  }
  function isGalaxyUIVisible() {
    return state.mode === 'galaxy' || (state.mode === 'transition' && state.transitionTo === 'galaxy');
  }

  function updateGalaxyToggleUI() {
    if (!galaxyToggle) return;
    const showGalaxyUI = isGalaxyUIVisible();
    galaxyToggle.classList.toggle('active', showGalaxyUI);
    galaxyToggle.setAttribute('aria-pressed', state.mode === 'galaxy' ? 'true' : 'false');
    galaxyToggle.textContent = showGalaxyUI ? 'Exit Galaxy Overview' : 'Galaxy Overview';
    const busy = state.traveling || state.arrival;
    galaxyToggle.disabled = busy && !isGalaxyUIVisible();
    galaxyToggle.title = galaxyToggle.disabled ? 'Galaxy Overview unavailable during travel' : 'Galaxy Overview (M)';
    const quickGalaxy = document.getElementById('quickGalaxy');
    if (quickGalaxy) {
      const label = quickGalaxy.querySelector('.cmd-label');
      const text = showGalaxyUI ? 'Exit Galaxy Overview' : 'Galaxy Overview';
      if (label && label.textContent !== text) label.textContent = text;
      quickGalaxy.setAttribute('aria-pressed', state.mode === 'galaxy' ? 'true' : 'false');
    }
  }

  function setModeClasses() {
    const showGalaxyUI = isGalaxyUIVisible();
    document.body.classList.toggle('galaxy-mode', showGalaxyUI);
    document.body.classList.toggle('galaxy-transition', state.mode === 'transition');
    document.body.classList.toggle('galaxy-exiting', state.mode === 'transition' && state.transitionTo === 'explore');
    updateGalaxyToggleUI();
  }

  function updateRouteLine() {
    if (space || !worldLines) return;
    const route = worldLines.querySelector('#routeLine');
    if (!route) return;
    let from = null, to = null;
    const showGalaxyUI = isGalaxyUIVisible();
    if (state.travel && state.travel.location) {
      // active travel path (cinematic) remains visible during travel
      from = { x: state.char.x, y: state.char.y };
      to = { x: state.travel.location.x, y: state.travel.location.y };
    } else if (state.targetLocationId) {
      // scouter-locked destination: tactical route appears immediately on selection
      const loc = getLocation(state.targetLocationId);
      const anchoredHere = state.anchor && state.anchor.planetId === state.targetLocationId && !state.traveling;
      if (loc && !anchoredHere) {
        from = { x: state.char.x, y: state.char.y };
        to = { x: loc.x, y: loc.y };
      }
    } else if (showGalaxyUI && state.overviewTargetId) {
      // strategic route planning overlay in galaxy overview
      const loc = getLocation(state.overviewTargetId);
      if (loc) {
        from = { x: state.char.x, y: state.char.y };
        to = { x: loc.x, y: loc.y };
      }
    }
    if (from && to) {
      route.setAttribute('x1', from.x);
      route.setAttribute('y1', from.y);
      route.setAttribute('x2', to.x);
      route.setAttribute('y2', to.y);
      route.classList.add('visible');
    } else {
      route.classList.remove('visible');
    }
  }

  function clampGalaxyView(v) {
    const baseScale = getBaseScale();
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    const margin = 140;
    const minZoom = clamp(fitCameraZoom(WORLD_W + margin * 2, WORLD_H + margin * 2, 1), 0.12, 1.05);
    const maxZoom = 1.8;
    const zoom = clamp(v.zoom, minZoom, maxZoom);
    const halfW = (vw / 2) / (baseScale * zoom);
    const halfH = (vh / 2) / (baseScale * zoom);
    const minX = -margin + halfW;
    const maxX = WORLD_W + margin - halfW;
    const minY = -margin + halfH;
    const maxY = WORLD_H + margin - halfH;
    return {
      x: minX <= maxX ? clamp(v.x, minX, maxX) : WORLD_W / 2,
      y: minY <= maxY ? clamp(v.y, minY, maxY) : WORLD_H / 2,
      zoom,
    };
  }

  function resetGalaxyView() {
    state.galaxyFree = false;
    state.viewTarget = getOverviewView();
  }

  function enterGalaxyMode() {
    if (space) { setSpaceOverview(true); return; }
    if (state.mode === 'galaxy' || state.mode === 'transition') return;
    if (state.traveling || state.arrival) return;
    closePanelImmediate();
    state.overviewTargetId = null;
    state.pendingTravel = null;
    state.galaxyFree = false;
    state.galaxyDrag = null;
    if (galaxyTooltip) { galaxyTooltip.classList.remove('visible'); galaxyTooltip.setAttribute('aria-hidden', 'true'); }
    // Pause gracefully: keep orbiting planets/rotations/glows, stop character travel sequences by not entering during them
    state.view = { x: state.camera.x, y: state.camera.y, zoom: state.cameraZoom || 1 };
    state.viewTarget = getOverviewView();
    state.mode = 'transition';
    state.transitionTo = 'galaxy';
    setModeClasses();
  }

  function exitGalaxyMode(targetId, startTravel) {
    if (state.mode !== 'galaxy') return;
    if (space) { state.pendingTravel = startTravel && targetId ? targetId : null; setSpaceOverview(false); return; }
    if (galaxyTooltip) { galaxyTooltip.classList.remove('visible'); galaxyTooltip.setAttribute('aria-hidden', 'true'); }
    state.galaxyDrag = null;
    state.galaxyFree = false;
    state.overviewTargetId = targetId || null;
    state.pendingTravel = startTravel && targetId ? targetId : null;
    // Smoothly zoom back toward character focus before resuming exploration/travel
    const focusZoom = state.focusZoom || 1.12;
    state.viewTarget = { x: state.char.x, y: state.char.y, zoom: focusZoom };
    state.mode = 'transition';
    state.transitionTo = 'explore';
    setModeClasses();
  }

  function toggleGalaxyMode() {
    if (state.mode === 'transition') return;
    if (state.mode === 'galaxy') exitGalaxyMode(null, false);
    else enterGalaxyMode();
  }

  function completeTransition() {
    if (state.mode !== 'transition') return;
    if (state.transitionTo === 'galaxy') {
      state.mode = 'galaxy';
      state.view = { ...state.viewTarget };
      setModeClasses();
      updateProgressUI();
      return;
    }
    if (state.transitionTo === 'explore') {
      state.mode = 'explore';
      state.view = { x: state.char.x, y: state.char.y, zoom: state.cameraZoom || state.focusZoom || 1 };
      setModeClasses();
      updateProgressUI();
      const pendingId = state.pendingTravel;
      state.pendingTravel = null;
      if (pendingId) {
        const loc = getLocation(pendingId);
        if (loc) {
          // Galaxy selection -> zoom back to character, keep highlighted, then power-up/hyperspace sequence
          state.overviewTargetId = null;
          flyTo(loc, { fromGalaxy: true });
          return;
        }
      }
      state.overviewTargetId = null;
    }
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function easeInQuad(t) { return t * t; }
  function easeOutQuad(t) { return 1 - (1 - t) * (1 - t); }
  function easeInOutQuad(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInCubic(t) { return t * t * t; }
  // Cinematic travel easing: pronounced acceleration at takeoff and deceleration before arrival
  function easeInOutTravel(t) {
    return t < 0.5
      ? 16 * t * t * t * t * t
      : 1 - Math.pow(-2 * t + 2, 5) / 2;
  }

  function getLocation(id) {
    return locations.find(l => l.id === id);
  }

  function getAnchorOffset(loc) {
    // Landing anchor on/near planet observation pad (planet is parent reference frame; only orbital movement inherited)
    return { x: 0, y: -(loc.size * 0.5 + 60) };
  }

  function orbitDistance(loc) {
    // Ellipse around the sun (focus at cx,cy) with periapsis at angle = peri.
    const a = loc.orbitA || loc.orbitRadius;
    const e = loc.orbitE || 0;
    return (a * (1 - e * e)) / (1 + e * Math.cos(loc.angle - (loc.periapsis || 0)));
  }

  function updatePlanetPosition(loc) {
    const r = orbitDistance(loc);
    loc.r = r;
    loc.x = loc.cx + Math.cos(loc.angle) * r;
    loc.y = loc.cy + Math.sin(loc.angle) * r;
    if (loc.el) {
      loc.el.style.left = loc.x + 'px';
      loc.el.style.top = loc.y + 'px';
    }
  }

  function updateOrbits(dt) {
    const freeze = prefersReducedMotion();
    for (const loc of locations) {
      if (!loc.paused && !freeze) {
        // Kepler's 2nd law (equal areas in equal time): dθ/dt = h / r^2, h = sqrt(mu * a * (1-e^2))
        const a = loc.orbitA || loc.orbitRadius;
        const e = loc.orbitE || 0;
        const mu = SOLAR_MU;
        const h = Math.sqrt(mu * a * Math.max(0.0001, (1 - e * e)));
        const r = Math.max(60, orbitDistance(loc));
        const omega = h / (r * r);
        loc._omegaNow = omega;
        loc.angle += omega * dt;
        if (loc.angle > Math.PI * 2 || loc.angle < -Math.PI * 2) {
          loc.angle %= Math.PI * 2;
        }
      }
      updatePlanetPosition(loc);
    }
  }

  function syncAnchorToPlanet() {
    if (!state.anchor || state.traveling || state.arrival) return;
    const loc = getLocation(state.anchor.planetId);
    if (!loc) return;
    state.char.x = loc.x + state.anchor.offsetX;
    state.char.y = loc.y + state.anchor.offsetY;
    state.charTilt = 0;
  }

  function attachToPlanet(loc) {
    const offset = getAnchorOffset(loc);
    state.anchor = { planetId: loc.id, offsetX: offset.x, offsetY: offset.y };
    state.cameraZoom = state.focusZoom || 1.08;
    syncAnchorToPlanet();
  }

  function detachFromPlanet() {
    if (!state.anchor) return;
    state.anchor = null;
    state.cameraZoom = 1;
  }

  // Opening approach: camera starts slightly wide and above the explorer, then settles onto Origin Prime.
  function updateIntroCamera(now) {
    const intro = state.introCam;
    if (!intro) return;
    if (state.mode !== 'explore' || state.traveling || state.arrival) { endIntroCamera(); return; }
    const p = clamp((now - intro.start) / intro.dur, 0, 1);
    const e = easeOutCubic(p);
    state.cameraZoom = lerp(intro.fromZoom, intro.toZoom, e);
    state.introOffsetX = lerp(intro.fromX || 0, 0, e);
    state.introOffsetY = lerp(intro.fromY || 0, 0, e);
    if (p >= 1) endIntroCamera();
  }

  function endIntroCamera() {
    const intro = state.introCam;
    state.introCam = null;
    state.introOffsetX = 0;
    state.introOffsetY = 0;
    if (intro) state.cameraZoom = intro.toZoom;
  }

  function triggerEnergyBurst() {
    character.classList.remove('power-up');
    void character.offsetWidth;
    character.classList.add('power-up');
  }

  function playLandingImpact(x, y) {
    if (!landingImpact) return;
    landingImpact.style.left = x + 'px';
    landingImpact.style.top = y + 'px';
    landingImpact.classList.remove('play');
    void landingImpact.offsetWidth;
    landingImpact.classList.add('play');
  }

  function markDiscovered(id) {
    const el = islandsLayer.querySelector(`.planet[data-id="${id}"]`);
    if (!el) return;
    el.classList.remove('discovered');
    void el.offsetWidth;
    el.classList.add('discovered');
    window.setTimeout(() => el.classList.remove('discovered'), 1000);
  }

  function spawnBurst(x, y, formId, count = 40) {
    if (space) return;
    const colors = formPalette(formId);
    const form = getForm(formId || state.selectedFormId);
    const sizeBoost = form.id === 'ssj3' ? 1.45 : (form.id === 'ui' ? 0.9 : 1);
    const n = form.id === 'ssj3' ? Math.round(count * 1.2) : count;
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + Math.random() * 0.35;
      const sp = 30 + Math.random() * (form.id === 'ssj3' ? 190 : 150);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.35 + Math.random() * 0.5,
        max: 1,
        size: (1.2 + Math.random() * 2.6) * sizeBoost,
        color: colors[i % colors.length],
      });
    }
  }

  function spawnGatherParticle() {
    if (state.particles.length > 420) return;
    const colors = formPalette(state.selectedFormId);
    const form = currentForm();
    const ang = Math.random() * Math.PI * 2;
    const dist = 38 + Math.random() * 70;
    const x = state.char.x + Math.cos(ang) * dist;
    const y = state.char.y - 20 + Math.sin(ang) * dist * 0.8;
    const pull = 1.4 + Math.random() * 1.6;
    const sizeBoost = form.id === 'ssj3' ? 1.5 : (form.id === 'ui' ? 0.85 : 1);
    state.particles.push({
      x, y,
      vx: (state.char.x - x) * pull + (Math.random() - 0.5) * 20,
      vy: (state.char.y - 20 - y) * pull + (Math.random() - 0.5) * 20,
      life: 0.28 + Math.random() * 0.28,
      max: 1,
      size: (1 + Math.random() * 2.2) * sizeBoost,
      color: colors[Math.floor(Math.random() * colors.length)],
      gather: true,
      noGrav: true,
      drag: 0.9,
    });
  }

  function emitTravelTrail(intensity, hyperspace) {
    const tr = state.travel;
    if (!tr || state.particles.length > 420) return;
    const nx = tr.nx, ny = tr.ny, px = tr.px, py = tr.py;
    const colors = formPalette(state.selectedFormId);
    const form = currentForm();
    const hs = hyperspace || 0;
    const count = 2 + Math.floor(intensity * 3) + Math.floor(hs * 3);
    const speed = 120 + intensity * 900 + hs * 1400;
    const streak = !(form.id === 'ui' && hs < 0.2); // UI: smoother, more star-like in calmer moments
    const sizeBoost = form.id === 'ssj3' ? 1.5 : (form.id === 'ui' ? 0.85 : 1);
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * (20 + hs * 18);
      const back = 6 + Math.random() * (14 + hs * 20);
      const velBack = speed * (0.18 + Math.random() * 0.35) + 40 + Math.random() * 120;
      const side = (Math.random() - 0.5) * (30 + intensity * 50 + hs * 30);
      state.particles.push({
        x: state.char.x - nx * back + px * spread,
        y: state.char.y - ny * back + py * spread + 8,
        vx: -nx * velBack + px * side,
        vy: -ny * velBack + py * side,
        life: 0.14 + Math.random() * (0.22 + hs * 0.18),
        max: 1,
        size: (1 + Math.random() * (1.4 + intensity * 1.6 + hs * 1.2)) * sizeBoost,
        color: colors[Math.floor(Math.random() * colors.length)],
        streak,
        noGrav: true,
        drag: 0.92,
      });
    }
    // occasional spark / UI star-like particle / SSJ2 lightning spark
    const sparkChance = form.id === 'ui' ? 0.38 : (form.id === 'ssj2' ? 0.34 : 0.26);
    if (Math.random() < sparkChance) {
      const c = (form.id === 'ssj2' && Math.random() < 0.35) ? '#ffffff' : colors[Math.floor(Math.random() * colors.length)];
      state.particles.push({
        x: state.char.x - nx * (10 + Math.random() * 14) + (Math.random() - 0.5) * 14,
        y: state.char.y - ny * (10 + Math.random() * 14) + (Math.random() - 0.5) * 14 + 8,
        vx: -nx * (40 + Math.random() * 120) + (Math.random() - 0.5) * 40,
        vy: -ny * (40 + Math.random() * 120) + (Math.random() - 0.5) * 40,
        life: 0.18 + Math.random() * 0.3,
        max: 1,
        size: (form.id === 'ui' ? 1.4 + Math.random() * 1.6 : 1.8 + Math.random() * 2.2) * sizeBoost,
        color: c,
        noGrav: true,
        drag: 0.95,
      });
    }
  }

  function ambientParticleCount() {
    const idx = Math.max(0, forms.findIndex(f => f.id === state.selectedFormId));
    const base = 42 + idx * 4;
    if (state.travel && state.travel.phase === 'charge') return base + 14;
    return base;
  }

  function makeAmbientParticle() {
    const idx = Math.max(0, forms.findIndex(f => f.id === state.selectedFormId));
    const colors = formPalette(state.selectedFormId);
    const form = currentForm();
    const isUI = form.id === 'ui';
    const sizeBoost = form.id === 'ssj3' ? 1.35 : (isUI ? 0.85 : 1);
    const drift = isUI ? 0.55 : 1;
    return {
      ambient: true,
      x: state.char.x + (Math.random() - 0.5) * 180,
      y: state.char.y + (Math.random() - 0.5) * 220,
      vx: (Math.random() - 0.5) * 18 * drift,
      vy: (-10 - Math.random() * 25 - idx * 2) * drift + (isUI ? (Math.random() - 0.5) * 10 : 0),
      life: 1.5 + Math.random() * 2.5 + (isUI ? 0.8 : 0),
      max: 1,
      size: (1 + Math.random() * (1.3 + idx * 0.12)) * sizeBoost,
      color: colors[Math.floor(Math.random() * colors.length)],
      drift: isUI ? 0.45 : 1,
    };
  }

  function updateParticles(dt) {
    const targetAmbient = ambientParticleCount();
    let ambientCount = 0;
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.ambient) {
        ambientCount++;
        const drift = p.drift || 1;
        p.vx += (Math.random() - 0.5) * 8 * dt * drift;
        // gently orbit around character (UI: smaller, calmer particle drift)
        const dx = state.char.x - p.x;
        const dy = (state.char.y - 40) - p.y;
        p.vx += dx * 0.02 * dt * drift;
        p.vy += dy * 0.02 * dt * drift;
        if (p.life <= 0) {
          if (ambientCount <= targetAmbient) {
            state.particles[i] = makeAmbientParticle();
          } else {
            state.particles.splice(i, 1);
            ambientCount--;
          }
        }
      } else {
        const drag = p.drag != null ? p.drag : 0.98;
        p.vx *= drag;
        p.vy *= drag;
        if (!p.noGrav) p.vy += 20 * dt;
        if (p.life <= 0) state.particles.splice(i, 1);
      }
    }
    while (ambientCount < targetAmbient) {
      state.particles.push(makeAmbientParticle());
      ambientCount++;
    }
  }

  function drawParticles() {
    ctx.clearRect(0, 0, WORLD_W, WORLD_H);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of state.particles) {
      const alpha = p.ambient ? Math.min(1, p.life) * 0.7 : Math.max(0, p.life / (p.max || 1));
      if (alpha <= 0) continue;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;
      if (p.streak) {
        const speed = Math.hypot(p.vx, p.vy);
        const len = Math.min(28, Math.max(4, speed * 0.03));
        const ang = speed > 0.01 ? Math.atan2(p.vy, p.vx) : 0;
        ctx.lineWidth = p.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - Math.cos(ang) * len, p.y - Math.sin(ang) * len);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';
    ctx.globalCompositeOperation = 'source-over';
  }

  function updateCharacterTransform() {
    if (space) return;
    const tilt = state.charTilt || 0;
    character.style.transform = `translate(${state.char.x}px, ${state.char.y}px) translate(-50%, -50%) rotate(${tilt}deg)`;
  }

  function setTravelVisuals() {
    const tr = state.travel;
    const hs = state.hyperspace || 0;
    if (!tr) {
      character.classList.remove('charging', 'hyperspace');
      if (hyperspaceOverlay) hyperspaceOverlay.style.setProperty('--hs-opacity', '0');
      state.charge = 0;
      state.hyperspace = 0;
      return;
    }
    character.classList.toggle('charging', tr.phase === 'charge');
    character.classList.toggle('hyperspace', hs > 0.05);
    if (hyperspaceOverlay) hyperspaceOverlay.style.setProperty('--hs-opacity', String(Math.min(0.55, hs * 0.55)));
  }

  function approach(current, target, dt, smoothTime) {
    const t = 1 - Math.exp(-dt / Math.max(0.0001, smoothTime));
    return current + (target - current) * t;
  }

  function damp(current, target, dt, smoothTime) {
    const t = 1 - Math.exp(-dt / Math.max(0.0001, smoothTime));
    return current + (target - current) * t;
  }

  function makeBoltPath(rng) {
    // random zig-zag arc around the aura, appearing briefly as electrical discharge
    const side = rng() < 0.5 ? -1 : 1;
    const startX = 80 + side * (18 + rng() * 28) + (rng() - 0.5) * 18;
    const startY = 62 + rng() * 55;
    const len = 22 + rng() * 38;
    const up = rng() < 0.55 ? -1 : 1;
    const endX = startX + side * (8 + rng() * 26) + (rng() - 0.5) * 18;
    const endY = startY + up * len;
    const segs = 3 + Math.floor(rng() * 3);
    let d = `M ${startX.toFixed(1)} ${startY.toFixed(1)}`;
    let x = startX, y = startY;
    for (let i = 1; i <= segs; i++) {
      const t = i / segs;
      const tx = startX + (endX - startX) * t;
      const ty = startY + (endY - startY) * t;
      const nx = -(endY - startY), ny = (endX - startX);
      const nl = Math.hypot(nx, ny) || 1;
      const jitter = (rng() - 0.5) * (14 - i * 1.2);
      x = tx + (nx / nl) * jitter;
      y = ty + (ny / nl) * jitter * 0.4;
      d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return d;
  }

  function updateSSJ2Lightning(now, dt, intensity) {
    if (!ssj2Bolts.length) return;
    const ss = state.ssj2 || (state.ssj2 = { bolts: [], t: 0 });
    const isSSJ2 = state.selectedFormId === 'ssj2';
    const show = isSSJ2 && intensity > 0.02;
    if (!show) {
      ss.bolts.length = 0;
      for (const b of ssj2Bolts) b.setAttribute('d', '');
      return;
    }
    // ensure bolt states exist
    if (ss.bolts.length !== ssj2Bolts.length) {
      ss.bolts = ssj2Bolts.map(() => ({ on: false, next: 0, off: 0, flicker: 0 }));
    }
    const t = now;
    // higher intensity -> more frequent, slightly longer presence; still brief and not constant
    const rate = 0.08 + intensity * 0.22; // average concurrent feel via spawn cadence
    for (let i = 0; i < ssj2Bolts.length; i++) {
      const b = ss.bolts[i];
      const el = ssj2Bolts[i];
      if (b.on) {
        if (t >= b.off) {
          b.on = false;
          b.next = t + 60 + Math.random() * (420 - intensity * 180);
          el.style.opacity = '0';
          el.setAttribute('d', '');
        } else {
          // quick flicker while alive
          b.flicker += dt * (18 + Math.random() * 20);
          const flick = 0.55 + Math.abs(Math.sin(b.flicker)) * 0.45;
          el.style.opacity = String(flick);
        }
      } else {
        if (!b.next) b.next = t + Math.random() * 300;
        if (t >= b.next) {
          // random chance to fire so bolts are sparse/energetic, not constant
          if (Math.random() < rate) {
            b.on = true;
            b.off = t + 30 + Math.random() * (55 + intensity * 35); // brief
            b.flicker = Math.random() * 10;
            const d = makeBoltPath(Math.random);
            el.setAttribute('d', d);
            el.classList.toggle('alt', Math.random() < 0.35); // occasional blue-white
            el.style.strokeWidth = (2.1 + Math.random() * 1.2).toFixed(2);
            el.style.opacity = '1';
          } else {
            b.next = t + 40 + Math.random() * 120;
          }
        }
      }
    }
  }

  function updateAvatar(now, dt) {
    if (!character) return;
    const av = state.avatar || (state.avatar = { lift: 0, sway: 0, flow: 0, spread: 0, energy: 0.1, float: 0, bob: 0, lean: 0, breathe: 0, eyeGlow: 0.1, light: 0.2, time: 0 });
    av.time += dt;

    const tr = state.travel;
    const traveling = !!(state.traveling && tr);
    const inSeq = !!state.transformSeq;
    const seqP = inSeq ? state.transformSeq.directed ? space.power.progress : clamp((now - state.transformSeq.start) / state.transformSeq.dur, 0, 1) : 0;

    // Expression system (subtle): neutral idle, focused travel, intense transform, confident arrival
    let expression = 'neutral';
    if (inSeq || (traveling && tr.phase === 'charge')) expression = 'intense';
    else if (traveling) expression = 'focused';
    else if (state.arrival || now < (state.arrivalPoseUntil || 0)) expression = 'confident';
    else expression = 'neutral';
    if (state.expression !== expression) state.expression = expression;
    if (character.dataset.expression !== expression) character.dataset.expression = expression;

    // Base pose from active form profile (configurable, not hardcoded)
    const profile = getFormProfile(state.selectedFormId);
    const pose = profile.hairPose || { lift: 0.02, spread: 0, flow: 0.04, rigidity: 0.4, float: 0, energy: 0.1 };
    const aura = profile.aura || {};

    let speed = 0;
    if (traveling) {
      if (tr.phase === 'charge') speed = 0.08 + (state.charge || 0) * 0.22;
      else if (tr.phase === 'launch') speed = 0.45 + easeInCubic(clamp((now - tr.phaseStart) / tr.launchDur, 0, 1)) * 0.55;
      else if (tr.phase === 'cruise') speed = 1;
      else if (tr.phase === 'exit') speed = clamp(1 - easeOutCubic(clamp((now - tr.phaseStart) / tr.exitDur, 0, 1)), 0.05, 1);
    }
    state.speedIntensity = speed;

    // Targets: unified hairstyle, smooth easing, no jitter. Hair treated as one silhouette.
    let tLift = pose.lift;
    let tSpread = pose.spread;
    let tFlow = pose.flow;      // trailing flow (momentum/speed)
    let tFloat = pose.float;
    let tEnergy = pose.energy;
    let tSway = 0;              // very subtle unified sway only
    let tLight = 0.16 + pose.energy * 0.26;
    let tEye = 0.1 + pose.energy * 0.32;
    const idleWave = Math.sin(now * 0.0014);
    let tBob = idleWave * 0.55; // minimal idle movement
    let tLean = (state.charTilt || 0) * 0.1;
    let tBreathe = Math.sin(now * 0.002) * 0.5 + 0.5;

    // Flight / takeoff / landing / charge motion responses (momentum-based, fluid)
    if (traveling && tr) {
      if (tr.phase === 'charge') {
        const cp = state.charge || 0;
        tEnergy += 0.22 + cp * 0.42;
        tLift += 0.08 + cp * 0.32; // energy rising -> hair lifts
        tSpread += 0.03 + cp * 0.12;
        tFlow += 0.02 + cp * 0.05;
        tFloat += cp * 0.04;
        tBob = -0.9 - cp * 1.0 + idleWave * 0.2;
        tLean *= 0.35;
        tLight += 0.2 + cp * 0.26;
        tEye += 0.22 + cp * 0.22;
      } else if (tr.phase === 'launch') {
        const lp = easeOutCubic(clamp((now - tr.phaseStart) / tr.launchDur, 0, 1));
        tEnergy += 0.28 + speed * 0.22;
        tLift += 0.06 + (1 - lp) * 0.18; // lifts with energy, then streams
        tSpread += 0.05 + speed * 0.06;
        tFlow += 0.22 + speed * 0.55;     // reacts to velocity, trails back
        tFloat += 0.03;
        tBob = -1.4 * (1 - lp) - speed * 0.35;
        tLean += (state.charTilt || 0) * 0.06;
        tLight += 0.3 + speed * 0.18;
        tEye += 0.26;
      } else if (tr.phase === 'cruise') {
        const hs = state.hyperspace || 0;
        tEnergy += 0.26 + hs * 0.08;
        tLift += 0.04 + pose.float * 0.12;
        tSpread += 0.04;
        tFlow += 0.55 + speed * 0.35 + hs * 0.25; // high-speed trailing
        tFloat += 0.04 + pose.float * 0.25;
        tBob = Math.sin(now * 0.0026) * 0.7;
        tLight += 0.28 + hs * 0.16;
        tEye += 0.24;
      } else if (tr.phase === 'exit') {
        const ep = easeOutCubic(clamp((now - tr.phaseStart) / tr.exitDur, 0, 1));
        const remain = 1 - ep;
        tEnergy += 0.14 + remain * 0.18;
        tLift += 0.03 + remain * 0.06;
        tFlow += remain * 0.55; // smoothly settles as speed drops
        tSpread += remain * 0.03;
        tBob = Math.sin(now * 0.0022) * 0.5 - remain * 0.25;
        tLight += 0.18 + remain * 0.12;
        tEye += 0.18;
      }
    } else if (state.arrival) {
      // Landing: hair smoothly returns to resting position
      const ap = clamp((now - state.arrival.startTime) / state.arrival.duration, 0, 1);
      const settle = Math.sin(ap * Math.PI);
      tEnergy += 0.12 * (1 - ap);
      tLift += 0.02 + (1 - ap) * 0.04;
      tFlow = pose.flow * (0.2 + ap * 0.8) + (1 - ap) * 0.08;
      tSpread *= 0.85;
      tBob = -settle * 1.1 + idleWave * 0.3 * ap;
      tLean *= 0.2;
      tLight += 0.18 * (1 - ap * 0.4);
      tEye += 0.14;
    } else {
      // Idle: very little movement, calm and natural (alive but not noisy)
      if (prefersReducedMotion()) {
        // static resting pose: no sway, drift or breathing oscillation
        tSway = 0;
        tFlow = pose.flow;
        tBob = 0;
        tBreathe = 0;
      } else {
        tSway = Math.sin(now * 0.0009) * 0.18;
        tFlow = pose.flow + Math.sin(now * 0.0011) * 0.012;
        tLift += Math.sin(now * 0.0012) * 0.006;
        tBob += Math.sin(now * 0.0011 + 0.4) * 0.18;
      }
    }

    // Transformation sequence: aura expands, energy gathers, hair gradually rises, settles energized
    if (inSeq) {
      const rise = easeOutCubic(clamp(seqP / 0.55, 0, 1));
      const settle = easeInOutQuad(clamp((seqP - 0.55) / 0.45, 0, 1));
      const surge = Math.sin(seqP * Math.PI);
      tEnergy += 0.22 + surge * 0.5;
      tLift += rise * 0.62 - settle * 0.08; // gradual lift with increasing energy
      tSpread += rise * 0.22 - settle * 0.05;
      tFlow += surge * 0.12;
      tFloat += pose.float * 0.4 + surge * 0.06;
      tLight += 0.28 + surge * 0.32;
      tEye += 0.22 + surge * 0.3;
      tBob += -surge * 0.6;
      tSway = Math.sin(now * 0.0012) * 0.25; // keep unified, no chaotic oscillation
      character.classList.add('transforming');
    } else {
      character.classList.remove('transforming');
    }

    // The charge-up button: everything rises with the energy gathered
    const gathered = charging.level;
    if (gathered > 0) {
      tEnergy += gathered * 0.7;
      tLift += gathered * 0.3;
      tFlow += gathered * 0.1;
      tLight += gathered * 0.5;
      tEye += gathered * 0.5;
    }

    // SSJ2 identity: aggressive electrical energy feel via stronger light/energy targets (bolts rendered separately)
    const ssj2Intensity = state.selectedFormId === 'ssj2' ? clamp(0.35 + tEnergy * 0.35 + speed * 0.25 + (inSeq ? 0.25 : 0), 0, 1) : 0;
    if (ssj2Intensity > 0) {
      tLight = Math.min(1, tLight + ssj2Intensity * 0.12);
      tEnergy = Math.min(1.5, tEnergy + ssj2Intensity * 0.08);
    }

    // Clamp targets
    tLift = clamp(tLift, 0, 1.25);
    tSpread = clamp(tSpread, 0, 0.6);
    tFlow = clamp(tFlow, 0, 1.4);
    tFloat = clamp(tFloat, 0, 0.6);
    tEnergy = clamp(tEnergy, 0, 1.5);
    tLight = clamp(tLight, 0.12, 1);
    tEye = clamp(tEye, 0.05, 1);
    tSway = clamp(tSway, -0.8, 0.8);

    // Lightweight "hair physics": eased response as one unified system (smooth, intentional)
    const rigidity = clamp(pose.rigidity == null ? 0.4 : pose.rigidity, 0.15, 0.9);
    const liftRate = lerp(0.2, 0.1, rigidity);
    const flowRate = lerp(0.16, 0.09, rigidity);
    const swayRate = 0.22; // heavily damped -> no jitter
    const spreadRate = 0.16;
    const energyRate = 0.14;

    av.lift = damp(av.lift, tLift, dt, liftRate);
    av.spread = damp(av.spread || 0, tSpread, dt, spreadRate);
    av.flow = damp(av.flow, tFlow, dt, flowRate);
    av.float = damp(av.float || 0, tFloat, dt, 0.2);
    av.energy = damp(av.energy, tEnergy, dt, energyRate);
    av.sway = damp(av.sway, tSway, dt, swayRate);
    av.bob = damp(av.bob || 0, tBob, dt, 0.14);
    av.lean = damp(av.lean || 0, tLean, dt, 0.12);
    av.breathe = damp(av.breathe || 0, tBreathe, dt, 0.3);
    av.light = damp(av.light || 0.2, tLight, dt, 0.16);
    av.eyeGlow = damp(av.eyeGlow, tEye, dt, 0.18);

    // Apply to CSS vars (drives unified hair groups, aura/local lighting, and subtle body motion)
    const st = character.style;
    st.setProperty('--hair-lift', av.lift.toFixed(4));
    st.setProperty('--hair-sway', av.sway.toFixed(4));
    st.setProperty('--hair-flow', av.flow.toFixed(4));
    st.setProperty('--hair-spread', av.spread.toFixed(4));
    st.setProperty('--hair-float', av.float.toFixed(4));
    st.setProperty('--hair-energy', av.energy.toFixed(4));
    st.setProperty('--body-bob', av.bob.toFixed(3) + 'px');
    st.setProperty('--body-lean', av.lean.toFixed(3) + 'deg');
    st.setProperty('--idle-breathe', av.breathe.toFixed(4));
    st.setProperty('--eye-glow', av.eyeGlow.toFixed(4));
    st.setProperty('--avatar-light', av.light.toFixed(4));
    st.setProperty('--travel-speed', (state.speedIntensity || 0).toFixed(3));

    // During transformation sequence, expand aura/glow for a powerful feel (local lighting increases)
    if (inSeq) {
      const rise = easeOutCubic(clamp(seqP / 0.45, 0, 1));
      const settle = easeInOutQuad(clamp((seqP - 0.55) / 0.45, 0, 1));
      const surge = Math.sin(seqP * Math.PI);
      const aScale = (aura.scale || 1) * (1 + rise * 0.26 - settle * 0.05);
      const aOp = (aura.opacity || 0.3) + surge * 0.2;
      st.setProperty('--aura-scale', aScale.toFixed(3));
      st.setProperty('--aura-opacity', clamp(aOp, 0.05, 0.95).toFixed(3));
      st.setProperty('--avatar-light', clamp(av.light + surge * 0.12, 0.12, 1).toFixed(4));
    } else {
      // ensure form profile aura values apply (in case overridden previously)
      if (aura.scale != null) st.setProperty('--aura-scale', gathered ? (Math.max(aura.scale, 0.8 * gathered) * (1 + gathered * 0.3)).toFixed(3) : String(aura.scale));
      if (aura.opacity != null) st.setProperty('--aura-opacity', gathered ? Math.min(0.95, aura.opacity + gathered * 0.45).toFixed(3) : String(aura.opacity));
    }

    // SSJ2: sharp, brief, random lightning arcs around the aura (authentic electrical discharge)
    updateSSJ2Lightning(now, dt, ssj2Intensity);
  }

  function selectPlanetFromGalaxy(location) {
    if (state.mode !== 'galaxy' || !location) return;
    state.overviewTargetId = location.id;
    state.targetLocationId = location.id;
    setMissionStatus(`Target Locked · ${location.destLabel || location.navLabel}`, 'locked');
    if (location.el) {
      location.el.classList.remove('selecting');
      void location.el.offsetWidth;
      location.el.classList.add('selecting');
    }
    updateProgressUI();
    updateRouteLine();
    // Galaxy selection -> zoom back toward character, keep highlighted, then begin hyperspace flow
    exitGalaxyMode(location.id, true);
  }

  function selectDestination(location) {
    if (!location) return;
    if (space) { travelInSpace(location); return; }
    if (state.mode === 'galaxy') {
      selectPlanetFromGalaxy(location);
      return;
    }
    if (state.mode === 'transition') return;
    if (state.traveling || state.arrival) return;

    // Scouter target lock: highlight + route appear immediately, then hyperdrive prep begins.
    state.targetLocationId = location.id;
    updateProgressUI();
    updateRouteLine();

    const anchoredHere = state.currentLocationId === location.id
      && state.anchor && state.anchor.planetId === location.id;

    if (anchoredHere) {
      setMissionStatus('Exploring Galaxy', 'normal');
      openPanel(location);
      return;
    }

    if (state._targetLockTimer) {
      window.clearTimeout(state._targetLockTimer);
      state._targetLockTimer = null;
    }

    if (location.el) {
      location.el.classList.remove('selecting');
      void location.el.offsetWidth;
      location.el.classList.add('selecting');
    }
    setMissionStatus(`Target Locked · ${location.destLabel || location.navLabel}`, 'locked');

    // Brief lock confirmation beat, then the existing cinematic charge/launch/hyperspace sequence.
    state._targetLockTimer = window.setTimeout(() => {
      state._targetLockTimer = null;
      if (state.mode !== 'explore' || state.traveling || state.arrival) return;
      if (state.targetLocationId !== location.id) return;
      flyTo(location);
    }, 520);
  }

  function flyTo(location, opts = {}) {
    if (state.mode === 'transition') return;
    if (state.mode === 'galaxy') {
      selectPlanetFromGalaxy(location);
      return;
    }
    if (state.traveling || state.arrival) return;
    if (!opts.fromGalaxy && state.currentLocationId === location.id && state.anchor && state.anchor.planetId === location.id && !infoPanel.classList.contains('open')) {
      state.targetLocationId = location.id;
      setMissionStatus('Exploring Galaxy', 'normal');
      updateProgressUI();
      openPanel(location);
      return;
    }
    if (!opts.fromGalaxy && state.currentLocationId === location.id && state.anchor && state.anchor.planetId === location.id) return;

    if (state._targetLockTimer) {
      window.clearTimeout(state._targetLockTimer);
      state._targetLockTimer = null;
    }
    state.targetLocationId = location.id;

    // Detach from current planet before departure/takeoff (current planet continues its orbit)
    if (state.anchor) {
      detachFromPlanet();
    }

    const prevId = state.currentLocationId;
    if (prevId && prevId !== location.id) {
      const prev = getLocation(prevId);
      if (prev) prev.paused = false;
    }
    // Pause target orbit and lock destination for stable navigation/landing
    location.paused = true;
    updatePlanetPosition(location);

    introHint.style.opacity = '0';
    closePanelImmediate();
    state.currentLocationId = location.id;
    updateProgressUI(); // instant selection feedback

    const anchorOffset = getAnchorOffset(location);
    const start = { x: state.char.x, y: state.char.y };
    const end = { x: location.x + anchorOffset.x, y: location.y + anchorOffset.y };
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const nx = dx / dist, ny = dy / dist;
    const px = -ny, py = nx;

    endIntroCamera();
    state.baseZoom = state.cameraZoom || 1;
    state.traveling = true;
    state.hyperspace = 0;
    state.charge = 0;
    state.speedIntensity = 0;
    state.expression = 'intense'; // power-up anticipation
    state.arrivalPoseUntil = 0;
    setMissionStatus('Hyperdrive Engaged', 'travel');
    state.travel = {
      location, start, end, dist, nx, ny, px, py,
      phase: 'charge',
      phaseStart: performance.now(),
      chargeDur: clamp(dist * 0.4, 600, 1100),
      launchDur: 320,
      cruiseDur: clamp(dist * 0.55, 450, 1500),
      exitDur: 700,
      launchFrac: 0.16,
      exitStartFrac: 0.84,
    };

    // Phase 1: Power-up (anticipation, charging energy)
    character.classList.add('traveling', 'charging');
    character.classList.remove('hyperspace');
    character.style.setProperty('--travel-speed', '0');
    state.charTilt = 0;
    if (hyperspaceOverlay) hyperspaceOverlay.style.setProperty('--hs-opacity', '0');
    triggerEnergyBurst();
  }

  function beginArrival(travel, now) {
    state.char.x = travel.end.x;
    state.char.y = travel.end.y;
    state.charTilt = 0;
    state.travel = null;
    state.traveling = false;
    state.hyperspace = 0;
    state.charge = 0;
    state.speedIntensity = 0;
    state.baseZoom = state.focusZoom || 1.12;
    state.cameraZoom = state.baseZoom;
    character.classList.remove('traveling', 'charging', 'hyperspace');
    character.style.setProperty('--travel-speed', '0');
    character.style.removeProperty('filter');
    if (hyperspaceOverlay) hyperspaceOverlay.style.setProperty('--hs-opacity', '0');

    // arrival: confident expression and landing settle pose
    state.expression = 'confident';
    state.arrivalPoseUntil = now + 1400;
    setMissionStatus(`Arriving · ${travel.location.destLabel || travel.location.navLabel}`, 'arriving');

    const formId = state.selectedFormId || 'base';
    const firstVisit = !state.visited.has(travel.location.id);
    const loc = travel.location;

    // landing sequence: impact/burst at the planet pad, character stands on anchor
    const impactY = loc.y - (loc.size * 0.5 + 8);
    playLandingImpact(loc.x, impactY);
    triggerEnergyBurst();
    spawnBurst(loc.x, impactY - 8, formId, 34);

    if (firstVisit) markDiscovered(travel.location.id);

    state.arrival = {
      location: travel.location,
      startTime: now,
      duration: 700,
      firstVisit,
    };
  }

  function updateArrival(now) {
    const arrival = state.arrival;
    if (!arrival) return;
    const p = clamp((now - arrival.startTime) / arrival.duration, 0, 1);
    // gentle zoom in then settle for cinematic landing (smooth continuation into focus)
    const zoomCurve = Math.sin(p * Math.PI);
    const base = state.baseZoom || state.focusZoom || 1.12;
    state.cameraZoom = base * (1 + zoomCurve * 0.05);
    if (p >= 1) {
      state.cameraZoom = base;
      finishArrival(arrival);
    }
  }

  function finishArrival(arrival) {
    state.arrival = null;
    const loc = arrival.location;
    // Resume orbit and attach character to planet anchor (planet becomes parent reference frame)
    loc.paused = false;
    updatePlanetPosition(loc);
    attachToPlanet(loc);
    updateCharacterTransform();
    worldToCameraTransform();

    state.visited.add(loc.id);
    state.overviewTargetId = null;
    state.targetLocationId = loc.id;
    setMissionStatus('Exploring Galaxy', 'normal');
    updateProgressUI();
    // keep confident pose briefly, then avatar update returns to neutral idle
    state.arrivalPoseUntil = Math.max(state.arrivalPoseUntil || 0, performance.now() + 600);
    // transformations are cosmetic/user-selected: do not reset or change form between planets
    // planet interface becomes available after arrival completes
    openPanel(loc);
  }

  function updateTravel(now) {
    const tr = state.travel;
    if (!tr) return;

    const elapsed = now - tr.phaseStart;
    const formId = state.selectedFormId || 'base';

    if (tr.phase === 'charge') {
      // Phase 1: Power-up (0.5-1.5s) - stop, aura expands, gather energy, camera zooms in
      const p = clamp(elapsed / tr.chargeDur, 0, 1);
      state.charge = easeInOutQuad(p);
      state.hyperspace = 0;
      state.char.x = tr.start.x;
      state.char.y = tr.start.y;
      state.charTilt = 0;
      state.cameraZoom = lerp(state.baseZoom, state.baseZoom * 1.12, state.charge);
      state.speedIntensity = 0.05 + state.charge * 0.12;

      // energy particles gather around character
      if (state.particles.length < 420) {
        const gatherCount = 1 + (Math.random() < 0.4 ? 1 : 0);
        for (let i = 0; i < gatherCount; i++) spawnGatherParticle();
      }

      const cg = state.charge;
      character.style.setProperty('--travel-speed', state.speedIntensity.toFixed(3));
      character.style.filter = `drop-shadow(0 0 ${8 + cg * 18}px var(--form-glow)) drop-shadow(0 0 ${3 + cg * 10}px var(--form-color))`;
      setTravelVisuals();

      if (p >= 1) {
        // Phase 2: Launch - sudden acceleration burst, bright energy flash
        tr.phase = 'launch';
        tr.phaseStart = now;
        character.classList.remove('charging');
        character.classList.add('traveling', 'hyperspace');
        triggerEnergyBurst();
        spawnBurst(state.char.x, state.char.y, formId, 22);
      }
      return;
    }

    if (tr.phase === 'launch') {
      const p = clamp(elapsed / tr.launchDur, 0, 1);
      const e = easeInCubic(p);
      const f = e * tr.launchFrac;
      state.char.x = tr.start.x + tr.nx * tr.dist * f;
      state.char.y = tr.start.y + tr.ny * tr.dist * f;
      state.charTilt = clamp(tr.nx * 10, -12, 12);
      state.charge = Math.max(0, 1 - p);
      state.hyperspace = easeOutQuad(p); // rapid entry toward hyperspace
      // camera eases back slightly but remains smooth/stable
      state.cameraZoom = lerp(state.baseZoom * 1.12, state.baseZoom * 1.03, easeOutQuad(p));

      const intensity = 0.45 + e * 0.55;
      state.speedIntensity = intensity;
      character.style.setProperty('--travel-speed', intensity.toFixed(3));
      character.style.filter = `drop-shadow(0 0 ${14 + intensity * 26}px var(--form-glow)) drop-shadow(0 0 ${6 + intensity * 14}px var(--form-color))`;
      emitTravelTrail(intensity, state.hyperspace);
      setTravelVisuals();

      if (p >= 1) {
        tr.phase = 'cruise';
        tr.phaseStart = now;
      }
      return;
    }

    if (tr.phase === 'cruise') {
      // Phase 4: Hyperspace cruise - incredible speed, streaks, character visible
      const p = clamp(elapsed / tr.cruiseDur, 0, 1);
      const span = tr.exitStartFrac - tr.launchFrac;
      const f = tr.launchFrac + p * span;
      state.char.x = tr.start.x + tr.nx * tr.dist * f;
      state.char.y = tr.start.y + tr.ny * tr.dist * f;
      state.charTilt = clamp(tr.nx * 8, -10, 10);
      state.hyperspace = 1;
      state.charge = 0;
      state.cameraZoom = lerp(state.cameraZoom, state.baseZoom * 1.02, 0.15);

      const intensity = 1;
      state.speedIntensity = intensity;
      character.style.setProperty('--travel-speed', intensity.toFixed(3));
      character.style.filter = `drop-shadow(0 0 ${24 + Math.sin(now * 0.02) * 3}px var(--form-glow)) drop-shadow(0 0 ${10}px var(--form-color))`;
      emitTravelTrail(intensity, 1);
      setTravelVisuals();

      if (p >= 1) {
        tr.phase = 'exit';
        tr.phaseStart = now;
      }
      return;
    }

    if (tr.phase === 'exit') {
      // Phase 5-6: Destination detection & hyperspace exit - fade effects, decelerate smoothly
      const p = clamp(elapsed / tr.exitDur, 0, 1);
      const e = easeOutCubic(p);
      const f = tr.exitStartFrac + e * (1 - tr.exitStartFrac);
      state.char.x = tr.start.x + tr.nx * tr.dist * f;
      state.char.y = tr.start.y + tr.ny * tr.dist * f;
      state.charTilt = clamp(tr.nx * 8 * (1 - e), -10, 10);
      state.hyperspace = 1 - easeInOutQuad(p);
      state.charge = 0;
      state.cameraZoom = lerp(state.baseZoom * 1.02, state.baseZoom, e);

      const intensity = Math.max(0.05, 1 - e);
      state.speedIntensity = intensity;
      character.style.setProperty('--travel-speed', intensity.toFixed(3));
      character.style.filter = `drop-shadow(0 0 ${10 + intensity * 18}px var(--form-glow)) drop-shadow(0 0 ${4 + intensity * 8}px var(--form-color))`;
      if (state.hyperspace > 0.02 || intensity > 0.1) emitTravelTrail(Math.max(0.15, intensity), state.hyperspace);
      setTravelVisuals();

      if (p >= 1) {
        state.char.x = tr.end.x;
        state.char.y = tr.end.y;
        beginArrival(tr, now);
      }
      return;
    }
  }

  function openPanel(location, station) {
    panelKicker.textContent = location.kicker || 'Planet';
    panelTitle.textContent = location.title;
    if (location.id === 'about') {
      panelBody.innerHTML = profilePanelHTML();
    } else {
      panelBody.innerHTML = location.content;
    }
    infoPanel.classList.add('open');
    infoPanel.setAttribute('aria-hidden', 'false');
    infoPanel.scrollTop = 0;
    if (space && space.insideId === location.id) addFlyButtons(location);
    if (station != null) focusPanelStation(location, station);
  }

  // On a planet, every section of its menu is also a place: picking one flies the explorer over to it.
  function addFlyButtons(location) {
    const names = getStations(location.id).map((st) => st.title);
    panelBody.querySelectorAll(STATION_SELECTORS[location.id]).forEach((el, i) => {
      // a heading and the text under it make one card
      let card = el;
      if (el.matches('.profile-lead, .profile-mission-label')) {
        card = document.createElement('div');
        el.before(card);
        const last = el.matches('.profile-lead') ? panelBody.querySelector('.profile-mission-label') : el.nextElementSibling.nextElementSibling;
        while (card.nextSibling && card.nextSibling !== last) card.appendChild(card.nextSibling);
      }
      card.classList.add('fly-card');
      card.dataset.station = i;
      const fly = document.createElement('button');
      fly.type = 'button';
      fly.className = 'fly-btn';
      fly.innerHTML = '<span aria-hidden="true">➤</span> Fly here';
      fly.setAttribute('aria-label', `Fly to ${names[i]}`);
      const head = card.querySelector('.facility-head');
      if (head) head.after(fly); else card.prepend(fly);
    });
    // every place at a glance, above the sections themselves
    const bar = document.createElement('nav');
    bar.className = 'fly-places';
    bar.setAttribute('aria-label', `Places on ${location.title}`);
    bar.innerHTML = '<p>Fly to</p>';
    names.forEach((name, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.fly = i;
      b.textContent = name;
      bar.appendChild(b);
    });
    panelBody.prepend(bar);
    markFlight();
  }
  // Show which place the explorer is flying to.
  function markFlight() {
    const to = space && space.state.tour ? String(space.state.tour.index) : null;
    panelBody.querySelectorAll('.fly-card').forEach((c) => {
      const on = c.dataset.station === to;
      c.classList.toggle('flying', on);
      c.querySelector('.fly-btn').lastChild.textContent = on ? ' On the way' : ' Fly here';
    });
    panelBody.querySelectorAll('[data-fly]').forEach((b) => b.classList.toggle('flying', b.dataset.fly === to));
  }
  function flyToStation(index) {
    if (!space || state.mode !== 'explore' || !space.flyTo(index)) return;
    // small screens: the menu covers the view, so it steps aside and comes back on arrival
    if (window.innerWidth <= 980) closePanelImmediate();
  }

  // Sections of each planet's existing content that become holo-boards inside the planet.
  const STATION_SELECTORS = {
    about: '.profile-lead, .profile-mission-label, .profile-actions',
    skills: '.skill-group, .skill-training',
    projects: '.facility',
    learning: '.timeline-item, .panel-note',
    leadership: '.timeline-item',
    career: '.card, .cta-row',
  };

  function getStations(id) {
    const loc = getLocation(id);
    const doc = document.createElement('template');
    doc.innerHTML = id === 'about' ? profilePanelHTML() : loc.content;
    const clean = (el) => {
      if (!el) return '';
      const copy = el.cloneNode(true);
      copy.querySelectorAll('[aria-hidden="true"]').forEach(n => n.remove());
      return copy.textContent.replace(/[\u2705\u2197]/g, '').replace(/\s+/g, ' ').trim();
    };
    const texts = (root, sel) => Array.from(root.querySelectorAll(sel)).map(clean).filter(Boolean);
    return Array.from(doc.content.querySelectorAll(STATION_SELECTORS[id])).map(el => {
      const st = { kicker: loc.title, title: '', sub: '', lines: [], bullets: true, key: el.dataset.facility || '' };
      if (el.matches('.profile-lead')) {
        return { ...st, title: 'About Me', sub: PROFILE.name, lines: [clean(el.nextElementSibling)], bullets: false };
      }
      if (el.matches('.profile-mission-label')) {
        const list = el.nextElementSibling;
        const facts = Array.from(list.querySelectorAll('div')).map(d => `${clean(d.querySelector('dt'))}: ${clean(d.querySelector('dd'))}`);
        return { ...st, title: clean(el), lines: facts.length ? facts : texts(list, 'li') };
      }
      if (el.matches('.profile-actions, .cta-row')) return { ...st, title: 'Connect', lines: texts(el, 'a') };
      if (el.matches('.skill-group')) return { ...st, title: clean(el.querySelector('h3')), lines: texts(el, 'li') };
      if (el.matches('.skill-training')) return { ...st, title: 'Current Training', sub: clean(el.querySelector('.skill-training-title')), lines: texts(el, 'li') };
      if (el.matches('.facility')) {
        return { ...st, title: clean(el.querySelector('.facility-name')), sub: clean(el.querySelector('.facility-project')) || clean(el.querySelector('.facility-status')),
          lines: [clean(el.querySelector('.facility-summary')), clean(el.querySelector('.facility-tech'))].filter(Boolean), bullets: false };
      }
      if (el.matches('.timeline-item')) {
        const [title, role] = clean(el.querySelector('strong')).split(' — ');
        return { ...st, title, sub: [role, clean(el.querySelector('.timeline-meta'))].filter(Boolean).join(' · '), lines: texts(el, 'li, p') };
      }
      if (el.matches('.card')) return { ...st, title: clean(el.querySelector('h3')), lines: texts(el, 'p'), bullets: false };
      const [title, ...rest] = clean(el).split(': ');
      return { ...st, title, lines: rest.join(': ').replace(/\.$/, '').split(/, (?![^(]*\))/).map(t => t.replace(/^and /, '')) };
    });
  }

  let unfolding = false; // the menu opens a card by itself: not a wish to fly there
  function focusPanelStation(location, station) {
    const el = panelBody.querySelectorAll(STATION_SELECTORS[location.id])[station];
    if (!el) return;
    const head = el.querySelector('.facility-head:not(.static)');
    if (head && head.getAttribute('aria-expanded') !== 'true') { unfolding = true; head.click(); unfolding = false; }
    const top = el.getBoundingClientRect().top - infoPanel.getBoundingClientRect().top + infoPanel.scrollTop;
    infoPanel.scrollTop = Math.max(0, top - 56);
    el.classList.add('station-flash');
    window.setTimeout(() => el.classList.remove('station-flash'), 1600);
  }
  function closePanelImmediate() {
    infoPanel.classList.remove('open');
    infoPanel.setAttribute('aria-hidden', 'true');
  }

  function getCurrentOrbitLabel() {
    if (state.travel && state.travel.location) {
      return `In Transit → ${state.travel.location.navLabel || state.travel.location.title}`;
    }
    if (state.currentLocationId) {
      const loc = getLocation(state.currentLocationId);
      if (loc) return loc.navLabel || loc.category || loc.title || 'Uncharted Space';
    }
    if (space && space.state.near) return `Near ${getLocation(space.state.near.id).navLabel}`;
    return 'Uncharted Space';
  }

  function destinationStatus(loc) {
    const anchoredHere = state.anchor && state.anchor.planetId === loc.id && !state.traveling;
    if (state.currentLocationId === loc.id && anchoredHere) {
      return { key: 'current', label: 'Current Location' };
    }
    if (state.visited.has(loc.id)) {
      return { key: 'visited', label: 'Visited' };
    }
    return { key: 'available', label: 'Available' };
  }

  function setMissionStatus(text, tone = 'normal', holdMs = 0) {
    state.missionStatus = text;
    state.missionTone = tone;
    if (state._missionTimer) {
      window.clearTimeout(state._missionTimer);
      state._missionTimer = null;
    }
    if (scouterMission) {
      scouterMission.textContent = text;
      scouterMission.dataset.tone = tone;
    }
    if (holdMs > 0) {
      state._missionTimer = window.setTimeout(() => {
        state._missionTimer = null;
        setMissionStatus('Exploring Galaxy', 'normal');
      }, holdMs);
    }
  }

  function updateScouterHud() {
    const orbitText = getCurrentOrbitLabel();
    if (scouterOrbit && scouterOrbit.textContent !== orbitText) scouterOrbit.textContent = orbitText;
    const form = currentForm();
    if (scouterForm && scouterForm.textContent !== form.name) scouterForm.textContent = form.name;
    if (scouterMission) {
      if (scouterMission.textContent !== state.missionStatus) scouterMission.textContent = state.missionStatus;
      if (scouterMission.dataset.tone !== state.missionTone) scouterMission.dataset.tone = state.missionTone;
    }
  }

  // Keep the radar bitmap in sync with its on-screen size so labels stay crisp.
  function sizeScouterRadar() {
    if (!scouterRadar || !radarCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = scouterRadar.getBoundingClientRect();
    const w = Math.max(180, Math.round(rect.width || 300));
    const h = Math.max(118, Math.round(rect.height || 150));
    const bw = Math.round(w * dpr);
    const bh = Math.round(h * dpr);
    if (scouterRadar.width !== bw || scouterRadar.height !== bh) {
      scouterRadar.width = bw;
      scouterRadar.height = bh;
    }
    radarCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    state._radarW = w;
    state._radarH = h;
  }

  function drawScouterRadar(now) {
    if (!radarCtx || !scouterRadar) return;
    // Radar is a readout, not an animation target: 20 fps is plenty and keeps the main loop light.
    if (now - state._lastRadarDraw < 50) return;
    state._lastRadarDraw = now;

    const W = state._radarW || scouterRadar.clientWidth || 300;
    const H = state._radarH || scouterRadar.clientHeight || 150;
    const R = Math.min(W < 260 ? 54 : 62, H / 2 - 9);
    const cx = R + (W < 260 ? 10 : 12);
    const cy = H / 2;
    const c = radarCtx;
    c.clearRect(0, 0, W, H);

    // background glass
    const bg = c.createRadialGradient(cx, cy, 4, cx, cy, R + 6);
    bg.addColorStop(0, 'rgba(20, 60, 96, 0.42)');
    bg.addColorStop(1, 'rgba(4, 12, 26, 0.92)');
    c.fillStyle = bg;
    c.beginPath();
    c.arc(cx, cy, R + 6, 0, Math.PI * 2);
    c.fill();

    // rings + crosshair
    c.strokeStyle = 'rgba(127, 211, 255, 0.18)';
    c.lineWidth = 1;
    [R * 0.38, R * 0.68, R].forEach(r => {
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.stroke();
    });
    c.strokeStyle = 'rgba(127, 211, 255, 0.12)';
    c.beginPath();
    c.moveTo(cx - R, cy); c.lineTo(cx + R, cy);
    c.moveTo(cx, cy - R); c.lineTo(cx, cy + R);
    c.stroke();

    // sweep wedge (disabled for reduced motion)
    if (!prefersReducedMotion()) {
      const sweep = ((now / 1000) % 4) / 4 * Math.PI * 2;
      const grad = c.createLinearGradient(cx, cy, cx + Math.cos(sweep) * R, cy + Math.sin(sweep) * R);
      grad.addColorStop(0, 'rgba(127, 211, 255, 0.34)');
      grad.addColorStop(1, 'rgba(127, 211, 255, 0)');
      c.strokeStyle = grad;
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(cx + Math.cos(sweep) * R, cy + Math.sin(sweep) * R);
      c.stroke();
      c.fillStyle = 'rgba(127, 211, 255, 0.06)';
      c.beginPath();
      c.moveTo(cx, cy);
      c.arc(cx, cy, R, sweep - 0.42, sweep);
      c.closePath();
      c.fill();
    }

    // radar centre follows the explorer (planet centre when anchored, ship position in transit)
    const anchorLoc = state.anchor ? getLocation(state.anchor.planetId) : null;
    const origin = (!state.traveling && anchorLoc) ? anchorLoc : { x: state.char.x, y: state.char.y };
    let maxDist = 900;
    locations.forEach(loc => {
      maxDist = Math.max(maxDist, Math.hypot(loc.x - origin.x, loc.y - origin.y));
    });
    const scale = (R - 9) / maxDist;
    const clampToRadar = (x, y) => {
      const dx = x - cx, dy = y - cy;
      const d = Math.hypot(dx, dy);
      if (d <= R - 7) return { x, y };
      const k = (R - 7) / (d || 1);
      return { x: cx + dx * k, y: cy + dy * k };
    };

    // solar orbit guides + sun marker (heliocentric radar)
    c.save();
    c.beginPath();
    c.arc(cx, cy, R + 4, 0, Math.PI * 2);
    c.clip();
    c.strokeStyle = 'rgba(255, 196, 110, 0.10)';
    c.lineWidth = 0.8;
    for (const loc of locations) {
      const or = (loc.orbitA || loc.orbitRadius || 0) * scale;
      const e = loc.orbitE || 0;
      const peri = loc.periapsis || 0;
      if (or > 2 && or < R * 2.2) {
        c.beginPath();
        c.ellipse(cx + (SUN.x - origin.x) * scale - Math.cos(peri) * or * e, cy + (SUN.y - origin.y) * scale - Math.sin(peri) * or * e, or, or * Math.sqrt(1 - e * e), peri, 0, Math.PI * 2);
        c.stroke();
      }
    }
    c.restore();
    const sunPos = clampToRadar(cx + (SUN.x - origin.x) * scale, cy + (SUN.y - origin.y) * scale);
    const sunGlow = c.createRadialGradient(sunPos.x, sunPos.y, 0, sunPos.x, sunPos.y, 8);
    sunGlow.addColorStop(0, 'rgba(255,245,200,0.95)');
    sunGlow.addColorStop(0.45, 'rgba(255,170,60,0.8)');
    sunGlow.addColorStop(1, 'rgba(255,120,30,0)');
    c.fillStyle = sunGlow;
    c.beginPath(); c.arc(sunPos.x, sunPos.y, 8, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffe08a';
    c.beginPath(); c.arc(sunPos.x, sunPos.y, 2.6, 0, Math.PI * 2); c.fill();

    const drawCode = (x, y, text, color) => {
      c.font = '600 7.5px Orbitron, Inter, sans-serif';
      c.fillStyle = color;
      c.textAlign = 'center';
      c.fillText(text, x, y + 2.5);
    };

    locations.forEach(loc => {
      const raw = { x: cx + (loc.x - origin.x) * scale, y: cy + (loc.y - origin.y) * scale };
      const p = clampToRadar(raw.x, raw.y);
      const status = destinationStatus(loc);
      const isTarget = state.targetLocationId === loc.id || state.overviewTargetId === loc.id;
      const color = status.key === 'current' ? '#57f2a4' : status.key === 'visited' ? '#9fd4ff' : 'rgba(127, 211, 255, 0.62)';

      // target brackets
      if (isTarget) {
        const pulse = prefersReducedMotion() ? 0 : Math.sin(now / 180) * 1.2;
        c.strokeStyle = '#ffd36e';
        c.lineWidth = 1.2;
        const s = 5 + pulse;
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
          c.beginPath();
          c.moveTo(p.x + sx * s, p.y + sy * (s - 2.4));
          c.lineTo(p.x + sx * s, p.y + sy * s);
          c.lineTo(p.x + sx * (s - 2.4), p.y + sy * s);
          c.stroke();
        });
        c.strokeStyle = 'rgba(255, 211, 110, 0.28)';
        c.beginPath();
        c.moveTo(cx, cy);
        c.lineTo(p.x, p.y);
        c.stroke();
      }

      c.fillStyle = color;
      c.beginPath();
      c.arc(p.x, p.y, status.key === 'current' ? 3.2 : 2.2, 0, Math.PI * 2);
      c.fill();
      if (status.key === 'current' || isTarget) {
        c.strokeStyle = color;
        c.lineWidth = 0.8;
        c.beginPath();
        c.arc(p.x, p.y, 5.2, 0, Math.PI * 2);
        c.stroke();
      }
      drawCode(p.x, p.y - 6, loc.radarCode || '', color);
    });

    // centre reticle = explorer
    c.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    c.lineWidth = 0.9;
    c.beginPath();
    c.arc(cx, cy, 2.2, 0, Math.PI * 2);
    c.moveTo(cx - 5, cy); c.lineTo(cx - 3, cy);
    c.moveTo(cx + 3, cy); c.lineTo(cx + 5, cy);
    c.moveTo(cx, cy - 5); c.lineTo(cx, cy - 3);
    c.moveTo(cx, cy + 3); c.lineTo(cx, cy + 5);
    c.stroke();

    // right-side readout
    const target = (state.targetLocationId && getLocation(state.targetLocationId))
      || (state.overviewTargetId && getLocation(state.overviewTargetId))
      || null;
    const panelX = cx + R + 12;
    const maxTextW = Math.max(40, W - panelX - 4);
    const rows = [22, 56, 90, 124].map(y => Math.min(y, H - 6));
    c.strokeStyle = 'rgba(127, 211, 255, 0.2)';
    c.beginPath();
    c.moveTo(panelX - 9, 14);
    c.lineTo(panelX - 9, H - 14);
    c.stroke();

    c.textAlign = 'left';
    c.font = '600 8px Orbitron, Inter, sans-serif';
    c.fillStyle = 'rgba(127, 211, 255, 0.7)';
    c.fillText('SCAN', panelX, rows[0]);
    c.fillText('LOCK', panelX, rows[1]);
    c.fillText('RANGE', panelX, rows[2]);
    c.fillText('LOG', panelX, rows[3]);

    c.font = '600 10px Orbitron, Inter, sans-serif';
    c.fillStyle = '#eaf7ff';
    c.fillText(state.traveling ? 'IN TRANSIT' : 'STABLE', panelX, rows[0] + 13);
    const fitText = (text) => {
      if (c.measureText(text).width <= maxTextW) return text;
      let out = text;
      while (out.length > 3 && c.measureText(out + '…').width > maxTextW) out = out.slice(0, -1);
      return out + '…';
    };
    if (target) {
      const dist = Math.round(Math.hypot(target.x - origin.x, target.y - origin.y));
      c.fillStyle = '#ffd36e';
      c.fillText(fitText(target.destLabel || target.title), panelX, rows[1] + 13);
      c.fillStyle = '#eaf7ff';
      c.font = '600 9px Orbitron, Inter, sans-serif';
      c.fillText(`${dist} u`, panelX, rows[2] + 13);
    } else {
      c.fillStyle = 'rgba(200, 220, 245, 0.55)';
      c.font = '600 9px Orbitron, Inter, sans-serif';
      c.fillText('NO LOCK', panelX, rows[1] + 13);
      c.fillStyle = '#eaf7ff';
      c.fillText(`${Math.round(maxDist)} u`, panelX, rows[2] + 13);
    }
    c.fillStyle = '#eaf7ff';
    c.font = '600 9px Orbitron, Inter, sans-serif';
    c.fillText(fitText(`${state.visited.size}/${locations.length} visited`), panelX, rows[3] + 13);
  }

  function updateGalaxyHud() {
    if (!galaxyHud) return;
    const show = isGalaxyUIVisible();
    galaxyHud.classList.toggle('visible', show);
    galaxyHud.setAttribute('aria-hidden', show ? 'false' : 'true');
    if (show && galaxyCurrentOrbit) {
      galaxyCurrentOrbit.textContent = getCurrentOrbitLabel();
    }
  }

  function updateProgressUI() {
    const highlightId = state.targetLocationId || state.overviewTargetId;
    document.querySelectorAll('.planet').forEach(el => {
      const id = el.dataset.id;
      const isCurrent = id === state.currentLocationId;
      const isTarget = id === highlightId && !isCurrent;
      const status = getLocation(id) ? destinationStatus(getLocation(id)) : { key: 'available' };
      el.classList.toggle('visited', state.visited.has(id));
      el.classList.toggle('active', isCurrent);
      el.classList.toggle('targeted', isTarget);
      el.classList.toggle('current-here', isCurrent && state.anchor && state.anchor.planetId === id);
      el.dataset.status = status.key;
    });
    locations.forEach(loc => {
      if (loc.pathEl) {
        const on = loc.id === state.currentLocationId || loc.id === highlightId;
        loc.pathEl.classList.toggle('active', on);
      }
    });
    document.querySelectorAll('.nav-item button[data-loc-id]').forEach(btn => {
      const id = btn.dataset.locId;
      const loc = locations.find(l => l.id === id);
      if (!loc) return;
      const status = destinationStatus(loc);
      const isCurrent = status.key === 'current';
      const isTarget = id === highlightId;
      btn.setAttribute('aria-current', isCurrent ? 'true' : 'false');
      btn.setAttribute('aria-label', `${loc.destLabel || loc.navLabel} — ${loc.destSub || loc.category || 'Destination'} (${status.label})`);
      btn.dataset.status = status.key;
      const item = btn.closest('.nav-item');
      if (item) {
        item.classList.toggle('visited', status.key === 'visited');
        item.classList.toggle('current-location', isCurrent);
        item.classList.toggle('locked', isTarget && !isCurrent);
      }
      const statusText = btn.querySelector('.dest-status-text');
      if (statusText && statusText.textContent !== status.label) statusText.textContent = status.label;
    });
    updateScouterHud();
    updateGalaxyHud();
    updateCharMarker();
    updateRouteLine();
    drawScouterRadar(performance.now());
    setModeClasses();
  }

  function updateCharMarker() {
    if (space || !charMarker) return;
    const loc = state.currentLocationId ? getLocation(state.currentLocationId) : null;
    // Contextual: show only in large-scale galaxy overview perspective (not during normal exploration)
    const showGalaxyUI = isGalaxyUIVisible();
    const hosted = !!(loc && state.anchor && state.anchor.planetId === loc.id && !state.traveling);
    const show = showGalaxyUI && hosted;
    if (!show) {
      charMarker.classList.remove('visible');
      charMarker.setAttribute('aria-hidden', 'true');
      return;
    }
    // Point to the planet currently hosting the Saiyan
    const offsetY = -(loc.size * 0.5 + 26);
    charMarker.style.left = loc.x + 'px';
    charMarker.style.top = (loc.y + offsetY) + 'px';
    if (charMarkerExplorer) charMarkerExplorer.textContent = `Explorer: ${PROFILE.name}`;
    if (charMarkerOrbit) charMarkerOrbit.textContent = `Current Orbit: ${loc.navLabel || loc.category || loc.title}`;
    // Scale appropriately with the galaxy map but remain readable at distant zoom levels
    const viewScale = Math.max(0.0001, state.scale || 1);
    const markerScale = clamp(1 / viewScale, 0.9, 2.6);
    charMarker.style.setProperty('--marker-scale', markerScale.toFixed(3));
    charMarker.classList.add('visible');
    charMarker.setAttribute('aria-hidden', 'false');
  }

  function showGalaxyTooltip(loc, evt) {
    if (!galaxyTooltip || state.mode !== 'galaxy') return;
    const status = destinationStatus(loc);
    const locked = state.targetLocationId === loc.id || state.overviewTargetId === loc.id;
    galaxyTooltip.innerHTML = `<strong>${loc.title}</strong><span>${loc.destSub || loc.subtitle || loc.category || loc.kicker || 'Planet'}</span><span class="status ${status.key} ${locked ? 'locked' : ''}">${status.label}${locked ? ' · Locked' : ''}</span>`;
    galaxyTooltip.classList.add('visible');
    galaxyTooltip.setAttribute('aria-hidden', 'false');
    if (evt) moveGalaxyTooltip(evt);
  }

  function moveGalaxyTooltip(evt) {
    if (!galaxyTooltip || !galaxyTooltip.classList.contains('visible')) return;
    const pad = 14;
    let x = evt.clientX + 14;
    let y = evt.clientY + 14;
    const w = galaxyTooltip.offsetWidth || 180;
    const h = galaxyTooltip.offsetHeight || 70;
    if (x + w + pad > window.innerWidth) x = evt.clientX - w - 14;
    if (y + h + pad > window.innerHeight) y = evt.clientY - h - 14;
    galaxyTooltip.style.left = Math.max(pad, x) + 'px';
    galaxyTooltip.style.top = Math.max(pad, y) + 'px';
  }

  function hideGalaxyTooltip() {
    if (!galaxyTooltip) return;
    galaxyTooltip.classList.remove('visible');
    galaxyTooltip.setAttribute('aria-hidden', 'true');
  }

  function renderIslands() {
    islandsLayer.innerHTML = '';
    navList.innerHTML = '';
    locations.forEach((loc) => {
      const btn = document.createElement('button');
      btn.className = 'planet';
      btn.dataset.id = loc.id;
      btn.style.setProperty('--planet-size', loc.size + 'px');
      btn.style.animationDelay = (loc.floatDelay || 0) + 's';
      if (loc.depth) btn.style.opacity = String(0.82 + loc.depth * 0.18);
      const displayLabel = loc.mapLabel || loc.navLabel || loc.title;
      btn.setAttribute('aria-label', `Travel to ${displayLabel}`);
      const projectDecor = loc.id === 'projects' ? `
          <span class="planet-tech-ring" aria-hidden="true"></span>
          <span class="planet-tech-ring ring-b" aria-hidden="true"></span>
          <span class="planet-satellites" aria-hidden="true">
            <span class="sat sat-a"></span>
            <span class="sat sat-b"></span>
            <span class="sat sat-c"></span>
          </span>
          <span class="planet-holo" aria-hidden="true"></span>
          <span class="planet-data-streams" aria-hidden="true"><span></span><span></span><span></span></span>
      ` : '';
      const projectSphere = loc.id === 'projects' ? `
            <span class="planet-cityscape" aria-hidden="true"></span>
            <span class="planet-gridlines" aria-hidden="true"></span>
      ` : '';
      btn.innerHTML = `
        <span class="planet-orb">
          <span class="planet-atmosphere"></span>
          ${projectDecor}
          <span class="planet-sphere">
            <span class="planet-texture"></span>
            ${projectSphere}
            <span class="planet-shade"></span>
          </span>
          <span class="planet-pad" aria-hidden="true"><span class="pad-glow"></span></span>
        </span>
        <span class="planet-label">${displayLabel}</span>
      `;
      const tex = btn.querySelector('.planet-texture');
      if (tex && loc.rotDuration) tex.style.animationDuration = loc.rotDuration + 's';

      const setPathHighlight = (on) => { if (loc.pathEl) loc.pathEl.classList.toggle('highlight', on); };
      btn.addEventListener('pointerenter', (e) => { setPathHighlight(true); showGalaxyTooltip(loc, e); });
      btn.addEventListener('pointermove', (e) => { moveGalaxyTooltip(e); });
      btn.addEventListener('pointerleave', () => { if (state.currentLocationId !== loc.id && state.overviewTargetId !== loc.id) setPathHighlight(false); hideGalaxyTooltip(); });
      btn.addEventListener('focus', () => { setPathHighlight(true); showGalaxyTooltip(loc); });
      btn.addEventListener('blur', () => { if (state.currentLocationId !== loc.id && state.overviewTargetId !== loc.id) setPathHighlight(false); hideGalaxyTooltip(); });
      btn.addEventListener('click', () => {
        if (state.mode === 'galaxy') {
          selectPlanetFromGalaxy(loc);
          return;
        }
        selectDestination(loc);
      });

      loc.el = btn;
      updatePlanetPosition(loc);
      islandsLayer.appendChild(btn);

      const li = document.createElement('li');
      li.className = 'nav-item';
      const navBtn = document.createElement('button');
      navBtn.type = 'button';
      navBtn.dataset.locId = loc.id;
      navBtn.innerHTML = `
        <span class="dest-icon" aria-hidden="true">${loc.icon || '🪐'}</span>
        <span class="dest-copy">
          <span class="dest-name">${loc.destLabel || loc.navLabel || loc.title}</span>
          <span class="dest-sub">${loc.destSub || loc.category || 'Destination'}</span>
        </span>
        <span class="dest-status" aria-hidden="true"><span class="dest-status-dot"></span><span class="dest-status-text">Available</span></span>
      `;
      navBtn.addEventListener('click', () => {
        selectDestination(loc);
        if (window.innerWidth <= 980) toggleMenu(false);
      });
      li.appendChild(navBtn);
      navList.appendChild(li);
    });
  }

  function drawWorldLines() {
    worldLines.setAttribute('viewBox', `0 0 ${WORLD_W} ${WORLD_H}`);
    // Galaxy overview visuals: subtle grid, constellation hints, heliocentric orbits, route indicator, and the sun.
    const grid = [];
    const step = 420;
    for (let x = 0; x <= WORLD_W; x += step) grid.push(`<line class="galaxy-grid" x1="${x}" y1="0" x2="${x}" y2="${WORLD_H}"></line>`);
    for (let y = 0; y <= WORLD_H; y += step) grid.push(`<line class="galaxy-grid" x1="0" y1="${y}" x2="${WORLD_W}" y2="${y}"></line>`);
    // No fixed constellation lines: a real solar system is defined by orbits around the sun.
    const constLines = '';
    // Draw true orbital paths (ellipses, sun at a focus) so motion reads as "real" orbits.
    const orbitRings = locations.map(loc => {
      const a = loc.orbitA || loc.orbitRadius;
      const e = loc.orbitE || 0;
      const b = a * Math.sqrt(Math.max(0, 1 - e * e));
      const focusOffset = a * e; // sun sits at one focus
      const rot = ((loc.periapsis || 0) * 180 / Math.PI).toFixed(2);
      const cx = (SUN.x - focusOffset).toFixed(2);
      const cy = SUN.y.toFixed(2);
      return `<ellipse class="orbit-path" data-id="${loc.id}" cx="${cx}" cy="${cy}" rx="${a.toFixed(2)}" ry="${b.toFixed(2)}" transform="rotate(${rot} ${SUN.x.toFixed(2)} ${SUN.y.toFixed(2)})"></ellipse>`;
    }).join('');
    worldLines.innerHTML = `
      <defs>
        <radialGradient id="sunCoreGrad" cx="35%" cy="32%" r="72%">
          <stop offset="0%" stop-color="#fffdf2" />
          <stop offset="18%" stop-color="#fff0a8" />
          <stop offset="45%" stop-color="#ffcc57" />
          <stop offset="72%" stop-color="#ff8a2a" />
          <stop offset="100%" stop-color="#d94812" />
        </radialGradient>
        <radialGradient id="sunGlowGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="rgba(255,236,170,0.95)" />
          <stop offset="35%" stop-color="rgba(255,170,60,0.45)" />
          <stop offset="70%" stop-color="rgba(255,120,30,0.16)" />
          <stop offset="100%" stop-color="rgba(255,110,20,0)" />
        </radialGradient>
        <radialGradient id="sunLimbGrad" cx="50%" cy="50%" r="50%">
          <stop offset="72%" stop-color="rgba(255,210,120,0)" />
          <stop offset="100%" stop-color="rgba(255,120,40,0.55)" />
        </radialGradient>
        <filter id="sunGlowFilter" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="12" result="blur" />
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="sunCoronaBlur" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <g class="galaxy-layer" aria-hidden="true">
        <circle class="galaxy-center-glow" cx="${SUN.x}" cy="${SUN.y}" r="1100"></circle>
        ${grid.join('')}
        ${constLines}
      </g>
      <g class="solar-system" aria-hidden="true">
        <circle class="sun-corona sun-corona-c" cx="${SUN.x}" cy="${SUN.y}" r="${(SUN.r * 4.8).toFixed(1)}"></circle>
        <circle class="sun-corona sun-corona-b" cx="${SUN.x}" cy="${SUN.y}" r="${(SUN.r * 3.2).toFixed(1)}"></circle>
        <circle class="sun-corona sun-corona-a" cx="${SUN.x}" cy="${SUN.y}" r="${(SUN.r * 2.2).toFixed(1)}" fill="url(#sunGlowGrad)"></circle>
        ${orbitRings}
        <g class="sun-body">
          <circle class="sun-halo" cx="${SUN.x}" cy="${SUN.y}" r="${(SUN.r * 1.85).toFixed(1)}" fill="url(#sunGlowGrad)" filter="url(#sunCoronaBlur)"></circle>
          <circle cx="${SUN.x}" cy="${SUN.y}" r="${SUN.r}" fill="url(#sunCoreGrad)" filter="url(#sunGlowFilter)"></circle>
          <circle cx="${SUN.x}" cy="${SUN.y}" r="${SUN.r}" fill="url(#sunLimbGrad)"></circle>
          <g class="sun-surface" opacity="0.22">
            <path d="M ${SUN.x - 52} ${SUN.y - 18} C ${SUN.x - 20} ${SUN.y - 42}, ${SUN.x + 18} ${SUN.y - 38}, ${SUN.x + 54} ${SUN.y - 10}" fill="none" stroke="#ffe8a8" stroke-width="5" stroke-linecap="round"/>
            <path d="M ${SUN.x - 58} ${SUN.y + 18} C ${SUN.x - 10} ${SUN.y + 44}, ${SUN.x + 24} ${SUN.y + 30}, ${SUN.x + 60} ${SUN.y + 12}" fill="none" stroke="#ffd27a" stroke-width="4" stroke-linecap="round"/>
            <circle cx="${SUN.x + 18}" cy="${SUN.y - 8}" r="7" fill="#ffb357" />
            <circle cx="${SUN.x - 26}" cy="${SUN.y + 24}" r="5" fill="#ffb357" />
          </g>
          <circle cx="${SUN.x - SUN.r * 0.28}" cy="${SUN.y - SUN.r * 0.30}" r="${(SUN.r * 0.22).toFixed(1)}" fill="rgba(255,255,235,0.45)"></circle>
        </g>
        <text class="sun-label" x="${SUN.x}" y="${(SUN.y + SUN.r + 34).toFixed(1)}" text-anchor="middle">SOLAR CORE</text>
      </g>
      <line id="routeLine" class="route-line" x1="0" y1="0" x2="0" y2="0"></line>
    `;
    locations.forEach(loc => {
      loc.pathEl = worldLines.querySelector(`.orbit-path[data-id="${loc.id}"]`);
    });
  }

  function renderTransformPanel() {
    if (!transformBody) return;
    transformBody.innerHTML = forms.map(f => `
      <button type="button" class="tf-btn" data-form="${f.id}" aria-pressed="false">
        <span class="tf-dot" style="--dot:${f.dot || '#88b6ff'}"></span><span>${f.name}</span>
      </button>
    `).join('');
    transformBody.querySelectorAll('.tf-btn').forEach(btn => {
      btn.addEventListener('click', () => setForm(btn.dataset.form));
    });
  }

  function renderCommandActions() {
    if (!commandActions) return;

    const githubIcon = `<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8 0C3.58 0 0 3.58 0 8a8 8 0 0 0 5.47 7.59c.4.07.55-.17.55-.38l-.01-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.05-.49.05-.49.8.06 1.23.83 1.23.83.71 1.22 1.87.87 2.33.67.07-.52.28-.87.5-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.6 7.6 0 0 1 8 3.87c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48l-.01 2.2c0 .21.15.46.55.38A8 8 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>`;
    const linkedinIcon = `<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M0 1.146C0 .513.526 0 1.175 0h13.65C15.474 0 16 .513 16 1.146v13.708c0 .633-.526 1.146-1.175 1.146H1.175C.526 16 0 15.487 0 14.854V1.146zm4.943 12.248V6.169H2.542v7.225h2.401zm-1.2-8.212c.837 0 1.358-.554 1.358-1.248-.015-.709-.52-1.248-1.342-1.248-.822 0-1.359.54-1.359 1.248 0 .694.521 1.248 1.327 1.248h.016zm4.908 8.212V9.359c0-.216.016-.432.08-.586.173-.431.568-.878 1.232-.878.869 0 1.216.662 1.216 1.634v3.865h2.401V9.25c0-2.22-1.184-3.252-2.764-3.252-1.274 0-1.845.7-2.165 1.193v.025h-.016a5.54 5.54 0 0 1 .016-.025V6.169h-2.4c.03.678 0 7.225 0 7.225h2.4z"/></svg>`;

    commandActions.innerHTML = `
      <li><a id="quickResume" class="command-action external" href="${PROFILE.resume}" target="_blank" rel="noopener noreferrer" aria-label="Open resume in a new tab"><span class="cmd-icon" aria-hidden="true">📄</span><span class="cmd-copy"><span class="cmd-label">Resume</span><small class="cmd-sub">Mission Dossier</small></span></a></li>
      <li><a id="quickGithub" class="command-action external github-link" href="${PROFILE.github}" target="_blank" rel="noopener noreferrer" aria-label="Open GitHub Repository Network in a new tab"><span class="cmd-icon icon-svg" aria-hidden="true">${githubIcon}</span><span class="cmd-copy"><span class="cmd-label">GitHub</span><small class="cmd-sub">Repository Network</small></span></a></li>
      <li><a id="quickLinkedin" class="command-action external linkedin-link" href="${PROFILE.linkedin}" target="_blank" rel="noopener noreferrer" aria-label="Open Professional Network Profile in a new tab"><span class="cmd-icon icon-svg" aria-hidden="true">${linkedinIcon}</span><span class="cmd-copy"><span class="cmd-label">LinkedIn</span><small class="cmd-sub">Network</small></span></a></li>
      <li><button type="button" id="quickTransform" class="command-action" data-action="transformations"><span class="cmd-icon" aria-hidden="true">⚡</span><span class="cmd-copy"><span class="cmd-label">Transformations</span><small class="cmd-sub">Saiyan Forms</small></span></button></li>
      <li><button type="button" id="quickGalaxy" class="command-action" data-action="galaxy" aria-pressed="false"><span class="cmd-icon" aria-hidden="true">🗺</span><span class="cmd-copy"><span class="cmd-label">Galaxy Overview</span><small class="cmd-sub">Strategic Map</small></span></button></li>
    `;

    commandActions.querySelectorAll('[data-action]').forEach(el => {
      el.addEventListener('click', () => {
        const action = el.dataset.action;
        if (action === 'galaxy') {
          toggleGalaxyMode();
        } else if (action === 'transformations') {
          if (transformPanel) {
            toggleTransformPanel(false);
            transformPanel.classList.remove('pulse-highlight');
            void transformPanel.offsetWidth;
            transformPanel.classList.add('pulse-highlight');
            window.setTimeout(() => transformPanel && transformPanel.classList.remove('pulse-highlight'), 900);
          }
        }
        if (window.innerWidth <= 980) toggleMenu(false);
      });
    });
  }

  function toggleTransformPanel(forceCollapsed) {
    if (!transformPanel) return;
    const collapsed = typeof forceCollapsed === 'boolean' ? forceCollapsed : !transformPanel.classList.contains('collapsed');
    transformPanel.classList.toggle('collapsed', collapsed);
    if (transformToggle) {
      transformToggle.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      transformToggle.setAttribute('aria-label', collapsed ? 'Expand transformations panel' : 'Collapse transformations panel');
    }
  }

  function initTransformPanelInteractions() {
    if (transformToggle) {
      transformToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleTransformPanel();
      });
    }
    if (!transformPanel || !transformHandle) return;

    let dragging = false, sx = 0, sy = 0, sl = 0, st = 0;
    const clampPos = (l, t) => {
      const vw = viewport.clientWidth, vh = viewport.clientHeight;
      const pw = transformPanel.offsetWidth, ph = transformPanel.offsetHeight;
      const maxL = Math.max(6, vw - pw - 6);
      const maxT = Math.max(6, vh - ph - 6);
      return { l: Math.min(maxL, Math.max(6, l)), t: Math.min(maxT, Math.max(6, t)) };
    };

    transformHandle.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.target.closest('#transformToggle')) return;
      const rect = transformPanel.getBoundingClientRect();
      const vrect = viewport.getBoundingClientRect();
      sl = rect.left - vrect.left;
      st = rect.top - vrect.top;
      sx = e.clientX; sy = e.clientY;
      dragging = true;
      transformPanel.style.left = sl + 'px';
      transformPanel.style.top = st + 'px';
      transformPanel.style.bottom = 'auto';
      transformPanel.style.right = 'auto';
      try { transformHandle.setPointerCapture(e.pointerId); } catch {}
      e.preventDefault();
    });

    transformHandle.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const p = clampPos(sl + (e.clientX - sx), st + (e.clientY - sy));
      transformPanel.style.left = p.l + 'px';
      transformPanel.style.top = p.t + 'px';
    });

    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      try { transformHandle.releasePointerCapture(e.pointerId); } catch {}
    };
    transformHandle.addEventListener('pointerup', endDrag);
    transformHandle.addEventListener('pointercancel', endDrag);

    window.addEventListener('resize', () => {
      if (transformPanel.style.left) {
        const l = parseFloat(transformPanel.style.left) || 0;
        const t = parseFloat(transformPanel.style.top) || 0;
        const p = clampPos(l, t);
        transformPanel.style.left = p.l + 'px';
        transformPanel.style.top = p.t + 'px';
      }
    });
  }

  // Phase 20 — adventure start: scouter boot sequence + first-time exploration guide
  const BRIEF_SEEN_KEY = 'saiyanPortfolio.briefSeen.v1';
  const briefLines = briefBoot ? Array.from(briefBoot.querySelectorAll('.boot-reveal')) : [];
  let briefOpen = false;
  let briefStage = 'guide';
  let briefReturnFocus = null;
  let briefTimers = [];
  let briefAutoStarted = false;

  function briefSeen() {
    try { return window.localStorage.getItem(BRIEF_SEEN_KEY) === '1'; } catch (err) { return false; }
  }

  function markBriefSeen() {
    try { window.localStorage.setItem(BRIEF_SEEN_KEY, '1'); } catch (err) {}
  }

  function clearBriefTimers() {
    briefTimers.forEach(id => window.clearTimeout(id));
    briefTimers = [];
  }

  function queueBrief(fn, ms) {
    briefTimers.push(window.setTimeout(() => {
      if (briefOpen) fn();
    }, ms));
  }

  function briefFocusables() {
    if (!welcomeOverlay) return [];
    return Array.from(welcomeOverlay.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])'))
      .filter(el => !el.disabled && el.getAttribute('aria-hidden') !== 'true' && el.offsetParent !== null);
  }

  function showBriefStage(stage) {
    briefStage = stage;
    const boot = stage === 'boot';
    if (briefBoot) {
      briefBoot.hidden = !boot;
      briefBoot.setAttribute('aria-hidden', boot ? 'false' : 'true');
    }
    if (briefGuide) {
      briefGuide.hidden = boot;
      briefGuide.setAttribute('aria-hidden', boot ? 'true' : 'false');
      if (!boot) {
        const scroller = briefGuide.querySelector('.welcome-scroll');
        if (scroller) scroller.scrollTop = 0;
      }
    }
    if (welcomeOverlay) {
      welcomeOverlay.setAttribute('aria-labelledby', boot ? 'bootName' : 'welcomeTitle');
      welcomeOverlay.setAttribute('aria-describedby', boot ? 'bootMission' : 'welcomeIntro');
    }
    if (boot) return;
    clearBriefTimers();
    briefLines.forEach(line => line.classList.add('on'));
    const target = welcomeStart || welcomeClose;
    if (target) window.setTimeout(() => {
      if (briefOpen && briefStage === 'guide') target.focus({ preventScroll: true });
    }, 70);
  }

  function startBootSequence() {
    if (!briefBoot) { showBriefStage('guide'); return; }
    briefLines.forEach(line => line.classList.remove('on'));
    if (prefersReducedMotion()) {
      briefLines.forEach(line => line.classList.add('on'));
      queueBrief(() => showBriefStage('guide'), 1200);
    } else {
      [120, 450, 780, 1120].forEach((t, i) => queueBrief(() => {
        if (briefLines[i]) briefLines[i].classList.add('on');
      }, t));
      // let the identified explorer + mission settle before revealing the guide
      queueBrief(() => showBriefStage('guide'), 2600);
    }
    if (briefSkip) window.setTimeout(() => {
      if (briefOpen && briefStage === 'boot') briefSkip.focus({ preventScroll: true });
    }, 80);
  }

  function openBrief(opts = {}) {
    if (!welcomeOverlay || briefOpen) return;
    briefOpen = true;
    if (space) space.power.meet(3600);
    briefAutoStarted = !!opts.auto;
    const active = document.activeElement;
    briefReturnFocus = active && active !== document.body && active !== document.documentElement && appRoot && appRoot.contains(active)
      ? active
      : null;
    if (appRoot) appRoot.setAttribute('inert', '');
    document.body.classList.add('brief-open');
    welcomeOverlay.classList.add('open');
    welcomeOverlay.setAttribute('aria-hidden', 'false');
    if (opts.auto && !opts.guide) {
      showBriefStage('boot');
      startBootSequence();
    } else {
      showBriefStage('guide');
    }
  }

  function closeBrief(opts = {}) {
    if (!welcomeOverlay || !briefOpen) return;
    const firstTime = briefAutoStarted;
    briefOpen = false;
    if (space) space.power.meet(2.6);
    briefAutoStarted = false;
    clearBriefTimers();
    welcomeOverlay.classList.remove('open');
    welcomeOverlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('brief-open');
    if (appRoot) appRoot.removeAttribute('inert');
    markBriefSeen();
    const back = briefReturnFocus;
    briefReturnFocus = null;
    if (back && document.contains(back)) back.focus({ preventScroll: true });
    else if (welcomeOverlay.contains(document.activeElement)) document.activeElement.blur();
    // First-time visitors land straight into the Origin Prime dossier (who / what / why).
    if (opts.explore && firstTime) {
      introHint.style.opacity = '0';
      if (space) spaceHud.toggleHelp(true);
      window.setTimeout(() => {
        if (briefOpen || state.mode !== 'explore' || state.traveling || state.arrival) return;
        const here = state.currentLocationId ? getLocation(state.currentLocationId) : null;
        if (here && state.anchor && state.anchor.planetId === here.id && !infoPanel.classList.contains('open')) openPanel(here);
      }, 320);
    }
  }

  function maybeAutoOpenBrief() {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('brief');
    if (mode === 'reset') {
      try { window.localStorage.removeItem(BRIEF_SEEN_KEY); } catch (err) {}
    }
    if (mode === '0') return;
    if (mode === '1' || mode === 'reset' || !briefSeen()) {
      const delay = prefersReducedMotion() ? 420 : 1950;
      window.setTimeout(() => {
        // never interrupt a jump the visitor already started
        if (state.traveling || state.arrival || state.mode !== 'explore') return;
        openBrief({ auto: true });
      }, delay);
    }
  }

  function initBrief() {
    if (!welcomeOverlay) return;
    if (welcomeStart) welcomeStart.addEventListener('click', () => closeBrief({ explore: true }));
    if (welcomeClose) welcomeClose.addEventListener('click', () => closeBrief());
    if (bootClose) bootClose.addEventListener('click', () => closeBrief());
    if (briefSkip) briefSkip.addEventListener('click', () => { if (briefOpen) showBriefStage('guide'); });
    if (openBriefBtn) openBriefBtn.addEventListener('click', () => openBrief({ guide: true }));
    welcomeOverlay.addEventListener('click', (e) => { if (e.target === welcomeOverlay) closeBrief(); });
    welcomeOverlay.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || !briefOpen) return;
      const nodes = briefFocusables();
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (!welcomeOverlay.contains(active)) {
        e.preventDefault();
        first.focus();
        return;
      }
      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  function toggleMenu(force) {
    const open = typeof force === 'boolean' ? force : !navPanel.classList.contains('open');
    navPanel.classList.toggle('open', open);
    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) sizeScouterRadar();
  }

  function tick(now) {
    const realDt = Math.max(0, (now - state.lastTime) / 1000);
    const dt = Math.min(0.05, realDt);
    state.lastTime = now;
    state.dt = dt;

    // planets/rotations/glows remain alive in all modes (overview feels alive)
    updateOrbits(space ? Math.min(0.25, realDt) : dt);
    if (space) { if (!spaceLost) tickSpace(now, dt, realDt); requestAnimationFrame(tick); return; }
    // keep anchored character following its planet's orbit even in galaxy/transition views
    syncAnchorToPlanet();
    // opening camera approach (no-op after it settles or once the explorer departs)
    updateIntroCamera(now);

    // transformation sequence (cosmetic, works anytime: idle, anchored, exploring, galaxy)
    updateTransformationSequence(now);

    if (state.mode === 'explore') {
      // update character position (single source of truth for camera/viewport)
      updateTravel(now);
      updateArrival(now);
      syncAnchorToPlanet();
    }

    // avatar dynamics: idle, flight/takeoff/landing, expressions, hair physics, lighting
    chargeFlat(dt);
    updateAvatar(now, dt);

    updateCharacterTransform();
    updateProgressUI(); // keep marker/route in sync with live orbit and state
    worldToCameraTransform();
    updateNebulaParallax();
    drawStars(now);
    updateParticles(dt);
    drawParticles();
    requestAnimationFrame(tick);
  }

  // ---- 3D space view ----------------------------------------------------------------------
  // app.js keeps owning content, forms, panels and the scouter; the engine reports where the explorer is.
  const ELECTRIC_FORMS = { ssj2: 0.75, ssj3: 0.22 };
  // Effects and sound choices, remembered between visits. "Reduce motion" starts with the calm version.
  const FX_KEY = 'saiyan-fx-v1';
  const fxSettings = (() => {
    const calm = prefersReducedMotion();
    const base = { cinema: !calm, shake: calm ? 0 : 1, flash: !calm, sound: true, volume: 0.7, quality: 'auto' };
    try {
      const saved = JSON.parse(window.localStorage.getItem(FX_KEY) || '{}');
      for (const k in base) if (typeof saved[k] === typeof base[k]) base[k] = saved[k];
    } catch (err) {}
    base.shake = clamp(base.shake, 0, 1); base.volume = clamp(base.volume, 0, 1);
    if (!['auto', 'high', 'low'].includes(base.quality)) base.quality = 'auto';
    return base;
  })();
  function changeFx(key, value) {
    fxSettings[key] = value;
    try { window.localStorage.setItem(FX_KEY, JSON.stringify(fxSettings)); } catch (err) {}
    if (key === 'quality') space.power.unstrain();
    if (key === 'sound' || key === 'volume') space.audio.refresh();
  }
  function initFxSettings() {
    const box = document.getElementById('fxSettings');
    box.hidden = false;
    box.querySelectorAll('[data-fx]').forEach((el) => {
      const key = el.dataset.fx;
      if (el.type === 'checkbox') el.checked = fxSettings[key]; else el.value = String(fxSettings[key]);
      el.addEventListener(el.type === 'range' ? 'input' : 'change', () => changeFx(key, el.type === 'checkbox' ? el.checked : key === 'quality' ? el.value : Number(el.value)));
    });
  }

  const powerCaption = document.getElementById('powerCaption');
  const showCaption = (title, sub, live) => {
    powerCaption.querySelector('strong').textContent = title;
    powerCaption.querySelector('small').textContent = sub;
    powerCaption.disabled = !live;
    powerCaption.classList.add('on');
  };
  // Steps of a transformation, reported by the 3D director.
  function onPower(step, id) {
    const name = getForm(id).name;
    // the charge-up button: announced only once it is full
    if (step === 'full') { showCaption('Maximum Power', 'Let go to release it', false); return; }
    if (step === 'unleash' || step === 'ease') { if (!space.power.running) powerCaption.classList.remove('on'); return; }
    if (step === 'start') {
      state.transformSeq = { from: state.selectedFormId, to: id, directed: true };
      document.body.classList.toggle('powering', space.power.locked);
      if (space.power.locked && window.innerWidth <= 980) toggleTransformPanel(true); // small screens: clear the shot
      if (id !== 'base') { setMissionStatus('Power Level Rising', 'travel'); showCaption(name, 'Tap or press Esc to cancel', true); }
    } else if (step === 'change') {
      setActiveForm(id); // hair, aura colours, header badge and scouter all switch on the blast
      if (id !== 'base') { showCaption(name, 'Transformation complete', false); setMissionStatus(`${name} Active`, 'arriving'); }
    } else if (step === 'control' || step === 'done' || step === 'cancel') {
      if (step !== 'control') state.transformSeq = null;
      if (step === 'cancel') applyFormVisualProfile(state.selectedFormId);
      document.body.classList.remove('powering');
      powerCaption.classList.remove('on');
      powerCaption.disabled = true;
      if (step !== 'control' && !state.traveling) setMissionStatus(space.insideId ? `Exploring ${getLocation(space.insideId).destLabel}` : 'Exploring Galaxy', 'normal');
    }
  }

  // ---- charge-up button -------------------------------------------------------------------
  // Hold it (touch, mouse, F, or Space and Enter on the focused button) and the aura builds; let go and the energy bursts
  // outwards. The 3D director owns the level there; the 2D map keeps its own.
  const chargeButton = document.getElementById('chargeButton');
  const chargeText = document.getElementById('chargeText');
  const charging = { by: new Set(), level: 0, shown: -1, timer: 0 };
  const holdCharge = (source, on) => {
    if (on) charging.by.add(source); else charging.by.delete(source);
    chargeButton.classList.toggle('on', charging.by.size > 0);
    chargeButton.setAttribute('aria-pressed', String(charging.by.size > 0));
  };
  function dropCharge() { window.clearTimeout(charging.timer); charging.by.clear(); holdCharge('', false); }
  function initCharge() {
    let finger = null;
    chargeButton.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || finger !== null) return;
      finger = e.pointerId;
      try { chargeButton.setPointerCapture(finger); } catch (_) {}
      holdCharge('pointer', true);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      chargeButton.addEventListener(type, (e) => { if (e.pointerId === finger) { finger = null; holdCharge('pointer', false); } });
    }
    chargeButton.addEventListener('contextmenu', (e) => e.preventDefault());
    chargeButton.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); // no text loupe on a long press
    const press = (e) => e.key === ' ' || e.key === 'Enter';
    chargeButton.addEventListener('keydown', (e) => { if (press(e)) { e.preventDefault(); holdCharge('focus', true); } });
    chargeButton.addEventListener('keyup', (e) => { if (press(e)) { e.preventDefault(); holdCharge('focus', false); } });
    chargeButton.addEventListener('blur', () => holdCharge('focus', false));
    // Voice and switch control can only click: charge all the way up, then let go.
    chargeButton.addEventListener('click', (e) => {
      if (e.detail > 0) return;
      window.clearTimeout(charging.timer);
      holdCharge('click', true);
      charging.timer = window.setTimeout(() => holdCharge('click', false), 3800);
    });
    document.addEventListener('keydown', (e) => {
      if (e.code !== 'KeyF' || e.ctrlKey || e.metaKey || e.altKey || briefOpen) return;
      if (e.target && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return;
      holdCharge('key', true);
    });
    document.addEventListener('keyup', (e) => { if (e.code === 'KeyF') holdCharge('key', false); });
    window.addEventListener('blur', () => { finger = null; dropCharge(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { finger = null; dropCharge(); } });
  }
  const chargeHeld = () => charging.by.size > 0 && state.mode === 'explore' && !briefOpen;
  // The 2D map: the level, and the burst when it is let go.
  function chargeFlat(dt) {
    const held = chargeHeld(), before = charging.level;
    charging.level = held ? Math.min(1, before + dt / 3.2) : damp(before, 0, dt, 0.3);
    if (charging.held && !held && before > 0.2) triggerEnergyBurst();
    charging.held = held;
    showCharge(charging.level);
  }
  function showCharge(level) {
    if (Math.abs(level - charging.shown) < 0.004 && level !== 1 && level !== 0) return;
    if (level === charging.shown) return;
    charging.shown = level;
    chargeButton.style.setProperty('--charge', level.toFixed(3));
    chargeButton.classList.toggle('full', level === 1);
    chargeText.textContent = level < 0.02 ? 'Charge' : level === 1 ? 'MAX' : `${Math.round(level * 100)}%`;
  }

  let spaceAvatarClock = 0;
  let spaceUiClock = 0;

  function tickSpace(now, dt, realDt) {
    const S = space.state;
    updateTransformationSequence(now);

    // mirror flight state into the fields the scouter, radar and avatar already read
    const moving = S.auto || space.busy;
    const targetId = S.auto ? S.auto.id : (S.next || (S.planet && S.planet.id));
    state.traveling = !!moving;
    state.travel = moving ? {
      location: getLocation(targetId),
      phase: S.auto && S.auto.phase === 'charge' ? 'charge' : 'cruise', phaseStart: now, launchDur: 1, exitDur: 1,
    } : null;
    state.charge = S.auto && S.auto.phase === 'charge' ? S.auto.power : 0;
    state.hyperspace = S.auto && S.auto.phase === 'cruise' ? 1 : 0;
    const inside = S.phase === 'inside' ? getLocation(S.planet.id) : null;
    if (inside) { state.char.x = inside.x; state.char.y = inside.y; }
    else { state.char.x = SUN.x + space.flight.pos.x / 2; state.char.y = SUN.y + space.flight.pos.z / 2; }

    spaceAvatarClock += dt;
    if (spaceAvatarClock > 0.045) { updateAvatar(now, Math.min(0.1, spaceAvatarClock)); spaceAvatarClock = 0; }

    const av = state.avatar;
    const profile = getFormProfile(state.selectedFormId);
    charging.level = space.power.gathered;
    showCharge(charging.level);
    const input = spaceControls.read();
    input.charge = chargeHeld();
    space.update(realDt, input, {
      hairLift: av.lift, hairFlow: Math.max(av.flow, space.flight.speedN * 0.5 + space.flight.boostN * 0.6),
      auraOpacity: profile.aura.opacity, auraScale: profile.aura.scale,
      arcs: ELECTRIC_FORMS[state.selectedFormId] || 0,
    });
    spaceHud.update(dt, { panelOpen: infoPanel.classList.contains('open') });

    spaceUiClock += dt;
    if (spaceUiClock > 0.12) { spaceUiClock = 0; updateProgressUI(); updateSpaceFocus(); }
  }

  // Keep the explorer centred in the area the open panels leave free.
  function updateSpaceFocus() {
    const w = viewport.clientWidth, h = viewport.clientHeight;
    const wide = window.innerWidth > 980;
    const open = infoPanel.classList.contains('open');
    const left = wide ? navPanel.offsetLeft + navPanel.offsetWidth : 0;
    const right = wide && open ? infoPanel.offsetLeft : w;
    viewport.style.setProperty('--taken-right', `${w - right}px`);
    viewport.style.setProperty('--focus-x', `${Math.round((left + right) / 2 - w / 2)}px`);
    space.setFocus((left + right) / 2, !wide && open ? Math.max(90, infoPanel.offsetTop / 2) : h * (h < 380 && state.mode === 'explore' ? 0.34 : 0.5));
  }

  function setSpaceOverview(open) {
    if (open && (state.mode !== 'explore' || state.traveling)) return;
    if (open) { closePanelImmediate(); state.overviewTargetId = null; state.pendingTravel = null; }
    hideGalaxyTooltip();
    spaceControls.release();
    state.mode = 'transition';
    state.transitionTo = open ? 'galaxy' : 'explore';
    space.setOverview(open);
    setModeClasses();
  }

  function travelInSpace(location) {
    if (state.mode === 'transition') return;
    state.targetLocationId = location.id;
    space.state.target = location.id;
    if (state.mode === 'galaxy') { state.overviewTargetId = location.id; exitGalaxyMode(location.id, true); return; }
    introHint.style.opacity = '0';
    if (space.insideId === location.id) { if (!space.busy) openPanel(location); return; }
    if (space.state.auto && space.state.auto.id === location.id) return;
    if (space.travelTo(location.id)) {
      closePanelImmediate();
      setMissionStatus(`Target Locked · ${location.destLabel}`, 'locked');
    }
    updateProgressUI();
  }

  function onSpaceAction(action) {
    if (state.mode !== 'explore') return;
    const S = space.state;
    if (action === 'help') { spaceHud.toggleHelp(); return; }
    if (S.phase === 'space' && action === 'interact') space.enterNear();
    if (S.phase !== 'inside') return;
    if (action === 'leave') space.leave();
    if (action === 'interact') openPanel(getLocation(S.planet.id), S.board ? S.board.index : null);
  }

  const spaceEvents = {
    power: onPower,
    autopilot(phase, id) {
      const label = getLocation(id).destLabel;
      if (phase === 'charge') triggerEnergyBurst();
      else if (phase === 'cruise') setMissionStatus('Hyperdrive Engaged', 'travel');
      else if (phase === 'approach') setMissionStatus(`Arriving · ${label}`, 'arriving');
      else setMissionStatus('Exploring Galaxy', 'normal');
    },
    // flights between the places of one planet
    tour(phase, id, index) {
      const place = space.state.interior.boards.find((b) => b.index === index).station.title;
      if (phase === 'start') setMissionStatus(`Flying to ${place}`, 'travel');
      else setMissionStatus(phase === 'arrive' ? `Arrived · ${place}` : `Exploring ${getLocation(id).destLabel}`, phase === 'arrive' ? 'arriving' : 'normal');
      markFlight();
      if (phase === 'arrive' && !infoPanel.classList.contains('open')) openPanel(getLocation(id), index);
    },
    entering(id) {
      state.targetLocationId = id;
      space.state.target = id;
      setMissionStatus(`Entering ${getLocation(id).destLabel}`, 'arriving');
    },
    entered(id) {
      const loc = getLocation(id);
      state.currentLocationId = id;
      state.anchor = { planetId: id, offsetX: 0, offsetY: 0 };
      state.visited.add(id);
      state.arrivalPoseUntil = performance.now() + 1600;
      setMissionStatus(`Exploring ${loc.destLabel}`, 'normal');
      updateProgressUI();
      // the planet's menu always opens on arrival, however you got here
      window.setTimeout(() => { if (space.insideId === id && !space.busy && !space.state.tour && state.mode === 'explore' && !infoPanel.classList.contains('open')) openPanel(loc); }, 1500);
    },
    leaving() { closePanelImmediate(); },
    left() {
      state.currentLocationId = null;
      state.anchor = null;
      if (!space.state.next) { state.targetLocationId = null; space.state.target = null; }
      setMissionStatus('Exploring Galaxy', 'normal');
      updateProgressUI();
    },
    overview(open) {
      state.mode = open ? 'galaxy' : 'explore';
      setModeClasses();
      const pending = state.pendingTravel;
      state.pendingTravel = null;
      if (open) return;
      state.overviewTargetId = null;
      if (pending) travelInSpace(getLocation(pending));
    },
  };

  // After the 3D view had to stop, say so in the 2D galaxy and leave the way back open.
  function offerSpaceAgain() {
    const note = document.createElement('a');
    note.className = 'space-again';
    note.href = window.location.pathname + '?view=3d&brief=0';
    note.textContent = 'Showing the lighter 2D map · Try 3D again';
    document.body.appendChild(note);
  }

  let spaceLost = false; // the browser holds the graphics context; nothing can be drawn until it returns it
  async function startSpace() {
    if (new URLSearchParams(window.location.search).has('again')) offerSpaceAgain();
    const spaceCanvas = document.getElementById('spaceCanvas');
    const probe = document.createElement('canvas').getContext('webgl2');
    if (!spaceCanvas || !probe || new URLSearchParams(window.location.search).get('view') === '2d') return false;
    const lose = probe.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    const { createSpace, createControls, createHud, readDevice } = await import('./space/index.js');
    const device = readDevice();
    if (!device.usable) { offerSpaceAgain(); return false; }
    if (document.fonts) await Promise.race([Promise.all(['700 40px Orbitron', '500 34px Inter'].map(f => document.fonts.load(f))).catch(() => {}), new Promise(done => window.setTimeout(done, 1500))]);
    document.body.classList.add('space-3d'); // shows the canvas, so it has a size
    const engine = createSpace({ canvas: spaceCanvas, locations, characterConfig: CHARACTER_CONFIG, getStations, still: prefersReducedMotion, on: spaceEvents, settings: fxSettings, quality: device.quality });
    const layer = document.getElementById('planetTags');
    spaceHud = createHud({
      engine, locations, layer,
      onSelect: (id) => selectDestination(getLocation(id)),
      onPrompt: () => onSpaceAction('interact'),
      onLeave: () => onSpaceAction('leave'),
      statusOf: (loc) => destinationStatus(loc).key,
      onHover: (loc, evt) => { if (!loc) hideGalaxyTooltip(); else showGalaxyTooltip(loc, evt); },
    });
    spaceControls = createControls({
      surface: spaceCanvas, engine,
      isBlocked: () => briefOpen,
      isOverview: () => state.mode === 'galaxy',
      onAction: onSpaceAction,
      onTap: (x, y) => {
        const hit = state.mode === 'transition' ? null : engine.pick(x, y);
        if (hit && hit.planet) selectDestination(getLocation(hit.planet));
        else if (hit && hit.board) openPanel(getLocation(engine.state.planet.id), hit.board.index);
      },
    });
    space = engine;
    // the hand-drawn avatar becomes the live pilot portrait in the scouter
    const portrait = document.getElementById('pilotPortrait');
    character.removeAttribute('style');
    portrait.appendChild(character);
    portrait.hidden = false;
    state.anchor = null;
    state.currentLocationId = null;
    state.targetLocationId = null;
    state.visited.clear();
    space.start('about');
    if (fxSettings.cinema || prefersReducedMotion()) space.power.meet(4, true); // open on the character's face
    space.applyForm(getFormProfile(state.selectedFormId), state.selectedFormId);
    initFxSettings();
    powerCaption.addEventListener('click', () => { powerCaption.blur(); space.power.cancel(); });
    toggleTransformPanel(true); // keep the flight view clear; expands on demand
    if (window.matchMedia('(pointer: coarse)').matches) document.getElementById('galaxyHint').textContent = 'Drag to pan · Pinch to zoom · Tap a planet to fly there';
    window.addEventListener('resize', () => { space.resize(); updateSpaceFocus(); });
    // Phones take the graphics context away when memory runs short or the tab rests. Carry on from the same spot when it
    // comes back; only if it never does, or keeps going, fall back to the 2D galaxy.
    let losses = 0, giveUp = 0;
    const toFlat = () => { window.location.replace(window.location.pathname + '?view=2d&brief=0&again=1'); };
    const waitForContext = () => { window.clearTimeout(giveUp); if (spaceLost && !document.hidden) giveUp = window.setTimeout(toFlat, 8000); };
    spaceCanvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      spaceLost = true;
      losses += 1;
      window.setTimeout(() => { losses -= 1; }, 120000);
      if (losses > 3) { toFlat(); return; }
      setMissionStatus('Restoring View', 'normal');
      waitForContext();
    });
    document.addEventListener('visibilitychange', waitForContext);
    spaceCanvas.addEventListener('webglcontextrestored', () => { window.clearTimeout(giveUp); spaceLost = false; space.recover(); setMissionStatus(space.state.planet ? `Exploring ${getLocation(space.state.planet.id).destLabel}` : 'Exploring Galaxy', 'normal'); });
    device.watch();
    if (new URLSearchParams(window.location.search).has('debug')) window.saiyanSpace = space;
    updateSpaceFocus();
    updateProgressUI();
    return true;
  }

  // events
  if (panelBody) {
    // click anywhere on a place in the menu to fly there; links still open, and selecting text is not a click
    panelBody.addEventListener('click', (e) => {
      if (unfolding) return;
      const place = e.target.closest('[data-fly]');
      if (place) { focusPanelStation(getLocation(space.insideId), Number(place.dataset.fly)); flyToStation(Number(place.dataset.fly)); return; }
      const card = e.target.closest('.fly-card');
      if (!card || e.target.closest('a, .facility-body') || String(window.getSelection())) return;
      const open = card.querySelector('.facility-head');
      if (open && open.getAttribute('aria-expanded') === 'true' && e.target.closest('.facility-head')) return; // this click folds the card away
      flyToStation(Number(card.dataset.station));
    });
    // Innovation Prime: facility selection / expand inside project archive
    panelBody.addEventListener('click', (e) => {
      const head = e.target.closest('.facility-head:not(.static)');
      if (!head || !panelBody.contains(head)) return;
      const facility = head.closest('.facility');
      const bodyId = head.getAttribute('aria-controls');
      const body = bodyId ? document.getElementById(bodyId) : null;
      if (!facility || !body) return;

      const expanded = head.getAttribute('aria-expanded') === 'true';
      const city = facility.closest('.ip-city');
      if (city) {
        city.querySelectorAll('.facility.operational').forEach((f) => {
          if (f === facility) return;
          f.classList.remove('active');
          const h = f.querySelector('.facility-head');
          const b = h && h.getAttribute('aria-controls') ? document.getElementById(h.getAttribute('aria-controls')) : null;
          if (h) h.setAttribute('aria-expanded', 'false');
          if (b) b.hidden = true;
        });
      }

      head.setAttribute('aria-expanded', String(!expanded));
      body.hidden = expanded;
      facility.classList.toggle('active', !expanded);

      if (!expanded) {
        const panel = infoPanel;
        window.requestAnimationFrame(() => {
          try {
            if (prefersReducedMotion()) {
              facility.scrollIntoView({ block: 'nearest' });
            } else {
              facility.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            }
          } catch (_) {
            if (panel) panel.scrollTop = facility.offsetTop - 24;
          }
        });
      }
    });
  }

  closePanel.addEventListener('click', closePanelImmediate);
  menuToggle.addEventListener('click', () => toggleMenu());
  if (galaxyToggle) galaxyToggle.addEventListener('click', () => toggleGalaxyMode());
  window.addEventListener('resize', () => {
    sizeScouterRadar();
    if (!space) { resizeCanvas(); resizeStarCanvas(); worldToCameraTransform(); updateNebulaParallax(); }
    updateProgressUI();
  });
  document.addEventListener('keydown', (e) => {
    if (briefOpen) {
      if (e.key === 'Escape') { e.preventDefault(); closeBrief(); }
      return;
    }
    if (e.key === 'Escape') {
      if (space && spaceHud.helpOpen) { spaceHud.toggleHelp(false); return; }
      if (space && space.power.stage !== 'idle' && !space.power.changed) { space.power.cancel(); return; }
      if (space && space.state.auto) { space.cancelAuto(); return; }
      if (space && space.state.tour) { space.cancelTour(); return; }
      if (state.mode === 'galaxy') { exitGalaxyMode(null, false); return; }
      closePanelImmediate(); toggleMenu(false);
      return;
    }
    // 1 to 7 pick a form, in the order of the transformations panel
    if (space && /^[1-7]$/.test(e.key) && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && !(e.target && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)))) {
      setForm(formOrder[Number(e.key) - 1]);
      return;
    }
    if ((e.key === 'm' || e.key === 'M') && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
      e.preventDefault();
      toggleGalaxyMode();
    }
  });

  // Galaxy overview navigation: drag to pan, wheel/pinch to zoom, double-click to re-center.
  function isGalaxyPannable() {
    return !space && state.mode === 'galaxy';
  }
  function galaxyViewFromClient(clientX, clientY) {
    const rect = viewport.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top, w: rect.width, h: rect.height };
  }
  function beginGalaxyDrag(e) {
    if (!isGalaxyPannable()) return;
    if (e.button !== 0) return;
    if (e.target.closest('button, a, input, textarea, select, .transform-panel, .menu-toggle, .top-pill, .scouter-panel, .panel, .welcome-brief')) return;
    // Let planet clicks still work (they also pan-select in galaxy mode); only pan on empty space / background.
    if (e.target.closest('.planet')) return;
    state.galaxyDrag = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: state.viewTarget.x,
      startY: state.viewTarget.y,
      moved: false,
    };
    viewport.classList.add('dragging');
    try { viewport.setPointerCapture(e.pointerId); } catch (_) {}
  }
  function moveGalaxyDrag(e) {
    const drag = state.galaxyDrag;
    if (!drag || e.pointerId !== drag.pointerId) return;
    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    state.galaxyFree = true;
    const baseScale = getBaseScale();
    const s = baseScale * (state.viewTarget.zoom || state.view.zoom || 1);
    const next = {
      x: drag.startX - dx / s,
      y: drag.startY - dy / s,
      zoom: state.viewTarget.zoom,
    };
    state.viewTarget = clampGalaxyView(next);
  }
  function endGalaxyDrag(e) {
    const drag = state.galaxyDrag;
    if (!drag || (e && e.pointerId != null && e.pointerId !== drag.pointerId)) return;
    state.galaxyDrag = null;
    viewport.classList.remove('dragging');
  }
  viewport.addEventListener('pointerdown', beginGalaxyDrag);
  viewport.addEventListener('pointermove', moveGalaxyDrag);
  viewport.addEventListener('pointerup', endGalaxyDrag);
  viewport.addEventListener('pointercancel', endGalaxyDrag);
  viewport.addEventListener('lostpointercapture', endGalaxyDrag);
  viewport.addEventListener('wheel', (e) => {
    if (!isGalaxyPannable()) return;
    e.preventDefault();
    const baseScale = getBaseScale();
    const current = state.viewTarget.zoom || state.view.zoom || 1;
    const factor = Math.exp(-e.deltaY * 0.0012);
    const nextZoomTarget = current * factor;
    const before = clampGalaxyView({ x: state.viewTarget.x, y: state.viewTarget.y, zoom: current });
    // zoom toward cursor
    const pt = galaxyViewFromClient(e.clientX, e.clientY);
    const worldX = before.x + (pt.x - pt.w / 2) / (baseScale * before.zoom);
    const worldY = before.y + (pt.y - pt.h / 2) / (baseScale * before.zoom);
    const afterZoom = clampGalaxyView({ x: before.x, y: before.y, zoom: nextZoomTarget }).zoom;
    const nextX = worldX - (pt.x - pt.w / 2) / (baseScale * afterZoom);
    const nextY = worldY - (pt.y - pt.h / 2) / (baseScale * afterZoom);
    state.galaxyFree = true;
    state.viewTarget = clampGalaxyView({ x: nextX, y: nextY, zoom: afterZoom });
  }, { passive: false });
  viewport.addEventListener('dblclick', (e) => {
    if (!isGalaxyPannable()) return;
    if (e.target.closest('.planet, button, a, input, textarea, select')) return;
    resetGalaxyView();
  });

  // camera/viewport: explore mode is character-centered; galaxy overview supports free pan/zoom.
  // init
  locations.forEach(loc => { loc.paused = false; updatePlanetPosition(loc); });
  applyCharacterConfig();
  renderIslands();
  renderTransformPanel();
  renderCommandActions();
  initCharge();
  sizeScouterRadar();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeScouterRadar);
  initTransformPanelInteractions();
  // On narrow screens the expanded panel would cover the character: start collapsed, expand on demand.
  if (window.matchMedia('(max-width: 760px)').matches) toggleTransformPanel(true);
  function startFlatWorld() {
    world.style.width = WORLD_W + 'px';
    world.style.height = WORLD_H + 'px';
    resizeCanvas();
    resizeStarCanvas();
    drawWorldLines();
    // Phase 20 — begin landed at Origin Prime (no travel animation on initial load)
    const originLocation = getLocation('about');
    if (originLocation) {
      originLocation.paused = false;
      updatePlanetPosition(originLocation);
      state.currentLocationId = originLocation.id;
      state.targetLocationId = originLocation.id;
      state.visited.add(originLocation.id);
      attachToPlanet(originLocation); // explorer is already on the Origin Prime pad
    } else {
      state.char.x = START_POS.x;
      state.char.y = START_POS.y;
      state.cameraZoom = state.focusZoom || 1.12;
    }
    state.arrival = null;
    state.traveling = false;
    state.travel = null;
    state.mode = 'explore';

    // Opening camera approach: wide and above the landing pad, settling into exploration view.
    const settleZoom = state.focusZoom || 1.12;
    state.baseZoom = settleZoom;
    if (!prefersReducedMotion()) {
      state.cameraZoom = 0.86;
      state.introCam = { start: performance.now(), dur: 1800, fromZoom: 0.86, toZoom: settleZoom, fromX: 0, fromY: -170 };
      state.introOffsetX = 0;
      state.introOffsetY = -170;
    } else {
      state.cameraZoom = settleZoom;
      state.introCam = null;
      state.introOffsetX = 0;
      state.introOffsetY = 0;
    }
    state.cameraTarget.x = state.char.x;
    state.cameraTarget.y = state.char.y;
    state.camera.x = state.char.x;
    state.camera.y = state.char.y;
    state.view = { x: state.char.x, y: state.char.y, zoom: state.cameraZoom };
    state.viewTarget = { x: state.char.x, y: state.char.y, zoom: state.cameraZoom };
    updateCharacterTransform();
    worldToCameraTransform();
    updateNebulaParallax();
    drawStars(performance.now());
    for (let i = 0; i < 60; i++) state.particles.push(makeAmbientParticle());
  }

  setModeClasses();
  setForm('base', { silent: true, instant: true });
  if (character) character.dataset.expression = 'neutral';
  initBrief();
  startSpace().catch((err) => {
    console.warn('3D view unavailable, using the 2D galaxy.', err);
    space = null;
    return false;
  }).then((ok) => {
    document.body.classList.toggle('space-3d', ok);
    if (!ok) startFlatWorld();
    document.body.classList.remove('space-loading');
    updateAvatar(performance.now(), 0.016);
    updateProgressUI();
    state.lastTime = performance.now();
    requestAnimationFrame(tick);
    // First-time visitors: the view settles on Origin Prime, then the scouter boot + guide begins.
    maybeAutoOpenBrief();
  });
})();
