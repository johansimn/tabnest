// Built-in topics. Each topic is scored from domains, URL paths, page titles,
// descriptions, headings and (on YouTube) channel and genre signals.

export const SENSITIVITY_THRESHOLDS = Object.freeze({
  strict: 8,
  balanced: 5,
  broad: 3,
});

export const GROUP_COLORS = ['grey', 'blue', 'red', 'yellow', 'green', 'pink', 'purple', 'cyan', 'orange'];

export const COLOR_META = Object.freeze({
  grey: { label: 'Slate', solid: '#7c8492', soft: '#eef0f3', ink: '#4d5563' },
  blue: { label: 'Ocean', solid: '#3f7df6', soft: '#e7efff', ink: '#2857bd' },
  red: { label: 'Tomato', solid: '#ef5350', soft: '#fde9e7', ink: '#b73532' },
  yellow: { label: 'Honey', solid: '#e6a817', soft: '#fff3cf', ink: '#8b6205' },
  green: { label: 'Leaf', solid: '#2aa873', soft: '#e2f5ec', ink: '#1b7750' },
  pink: { label: 'Bubblegum', solid: '#e95a9a', soft: '#fce7f1', ink: '#ad326d' },
  purple: { label: 'Grape', solid: '#8a63e8', soft: '#f0eafd', ink: '#5f3fbb' },
  cyan: { label: 'Lagoon', solid: '#0ea5c4', soft: '#e1f5fa', ink: '#08758c' },
  orange: { label: 'Tangerine', solid: '#f47b35', soft: '#ffecdf', ink: '#b25018' },
});

export const MAX_TABS_OPTIONS = [2, 3, 4];

const CATEGORY_LIST = [
  {
    key: 'jobs',
    label: 'Job Hunt',
    color: 'orange',
    priority: 100,
    description: 'Job boards, career pages, applications and interview prep.',
    example: 'LinkedIn jobs, Greenhouse, company careers pages',
    domains: [
      'linkedin.com/jobs', 'linkedin.com/job', 'linkedin.com/talent', 'indeed.com', 'glassdoor.com',
      'ziprecruiter.com', 'monster.com', 'careerbuilder.com', 'dice.com', 'simplyhired.com',
      'handshake.com', 'joinhandshake.com', 'wellfound.com', 'angel.co', 'usajobs.gov', 'greenhouse.io',
      'lever.co', 'ashbyhq.com', 'myworkdayjobs.com', 'smartrecruiters.com', 'icims.com', 'jobvite.com',
      'taleo.net', 'successfactors.com', 'recruitee.com', 'teamtailor.com', 'breezy.hr', 'workable.com',
      'bamboohr.com/careers', 'upwork.com', 'fiverr.com', 'toptal.com', 'freelancer.com', 'levels.fyi',
      'hired.com', 'builtin.com', 'otta.com', 'workatastartup.com', 'ycombinator.com/jobs', 'remotive.com',
      'remoteok.com', 'weworkremotely.com', 'flexjobs.com', 'theladders.com', 'snagajob.com', 'amazon.jobs',
    ],
    urlPatterns: [
      '/careers', '/career', '/jobs', '/job/', '/positions/', '/open-roles', '/open-positions', '/vacancies',
      '/vacancy/', '/join-us', '/work-with-us', 'gh_jid=', 'jobid=', 'job_id=',
    ],
    strong: [
      'job search', 'job opening', 'job openings', 'job application', 'job applications', 'job description',
      'job alert', 'job alerts', 'job board', 'job boards', 'job listing', 'job listings', 'job posting',
      'job postings', 'job opportunity', 'job opportunities', 'now hiring', 'we are hiring', "we're hiring",
      'hiring', 'open roles', 'open positions', 'career opportunities', 'apply now', 'internship', 'internships',
      'intern', 'recruiter', 'recruitment', 'resume', 'cover letter', 'interview questions', 'interview prep',
      'interview preparation', 'responsibilities', 'qualifications', 'salary', 'salaries', 'compensation',
      'offer letter', 'career fair', 'work from home', 'remote jobs', 'find a job', 'startup jobs', 'tech jobs',
      'government jobs',
    ],
    keywords: [
      'job', 'jobs', 'career', 'careers', 'apply', 'application', 'candidate', 'applicants', 'full-time',
      'part-time', 'contract', 'remote', 'hybrid', 'onsite', 'benefits', 'pto', 'vacation', 'equity', 'bonus',
      'relocation', 'visa sponsorship', 'degree',
    ],
  },
  {
    key: 'tech',
    label: 'IT & Dev',
    color: 'blue',
    priority: 76,
    description: 'Code, repos, API docs, servers, networking and troubleshooting.',
    example: 'GitHub, Stack Overflow, cloud consoles, IT support guides',
    domains: [
      'github.com', 'githubusercontent.com', 'gitlab.com', 'bitbucket.org', 'stackoverflow.com',
      'stackexchange.com', 'superuser.com', 'serverfault.com', 'askubuntu.com', 'npmjs.com', 'yarnpkg.com',
      'pnpm.io', 'pypi.org', 'crates.io', 'packagist.org', 'rubygems.org', 'docker.com', 'hub.docker.com',
      'kubernetes.io', 'developer.mozilla.org', 'devdocs.io', 'dev.to', 'hashnode.com', 'css-tricks.com',
      'smashingmagazine.com', 'web.dev', 'react.dev', 'reactjs.org', 'vuejs.org', 'angular.dev', 'svelte.dev',
      'nextjs.org', 'nodejs.org', 'python.org', 'docs.python.org', 'rust-lang.org', 'go.dev', 'golang.org',
      'typescriptlang.org', 'javascript.info', 'w3schools.com', 'geeksforgeeks.org', 'leetcode.com',
      'hackerrank.com', 'codewars.com', 'codechef.com', 'codeforces.com', 'topcoder.com', 'vercel.com',
      'netlify.com', 'railway.app', 'render.com', 'fly.io', 'heroku.com', 'digitalocean.com', 'linode.com',
      'aws.amazon.com', 'portal.azure.com', 'azure.microsoft.com', 'cloud.google.com', 'console.cloud.google.com',
      'cloudflare.com', 'dash.cloudflare.com', 'terraform.io', 'ansible.com', 'jenkins.io', 'circleci.com',
      'travis-ci.com', 'supabase.com', 'firebase.google.com', 'console.firebase.google.com', 'planetscale.com',
      'neon.tech', 'mongodb.com', 'postgresql.org', 'mysql.com', 'redis.io', 'sqlite.org', 'prisma.io',
      'graphql.org', 'apollographql.com', 'postman.com', 'insomnia.rest', 'swagger.io', 'openapis.org',
      'grafana.com', 'sentry.io', 'datadoghq.com', 'newrelic.com', 'splunk.com', 'elastic.co', 'learn.microsoft.com',
      'docs.microsoft.com', 'localhost', '127.0.0.1', 'vercel.app', 'netlify.app', 'pages.dev', 'github.io',
      'onrender.com', 'fly.dev', 'ngrok.io', 'ngrok-free.app', 'trycloudflare.com', 'gitpod.io', 'codesandbox.io',
      'csb.app', 'replit.com', 'replit.dev', 'stackblitz.com', 'codepen.io', 'jsfiddle.net', 'glitch.me',
      'herokuapp.com', 'sourcegraph.com', 'regex101.com', 'caniuse.com', 'npmtrends.com', 'bundlephobia.com',
      'socket.dev', 'snyk.io', 'owasp.org', 'portswigger.net', 'hackthebox.com', 'tryhackme.com', 'kali.org',
      'ubuntu.com', 'debian.org', 'archlinux.org', 'redhat.com', 'linux.org', 'gnu.org', 'news.ycombinator.com',
      'computerhope.com', 'howtogeek.com', 'xda-developers.com', 'techpowerup.com', 'cve.org', 'nvd.nist.gov',
      'virustotal.com', 'techcrunch.com', 'theverge.com', 'arstechnica.com', 'wired.com', 'engadget.com', 'cnet.com',
      'zdnet.com', 'gizmodo.com', 'tomshardware.com', 'anandtech.com',
    ],
    urlPatterns: [],
    strong: [
      'stack overflow', 'stackoverflow', 'pull request', 'merge request', 'source code', 'command line',
      'terminal command', 'api reference', 'api documentation', 'developer documentation', 'devops',
      'github actions', 'ci/cd', 'unit test', 'unit tests', 'integration test', 'integration tests', 'code review',
      'system design', 'data structures', 'data structures and algorithms', 'active directory', 'it support',
      'tech support', 'help desk', 'service desk', 'network security', 'cyber security', 'cybersecurity',
      'penetration testing', 'pen testing', 'bug fix', 'bug fixes', 'localhost', 'docker compose', 'docker-compose',
      'kubernetes', 'kubectl', 'power shell', 'windows server', 'windows 11', 'windows 10', 'blue screen', 'bsod',
      'wifi password', 'wi-fi password', 'router setup', 'port forwarding', 'dns server', 'ip address', 'ipconfig',
      'command prompt', 'device manager', 'bios update', 'driver update', 'drivers', 'firmware update',
      'system restore', 'factory reset', 'hard drive', 'ssd upgrade', 'ram upgrade', 'motherboard', 'graphics card',
      'gpu driver', 'nvidia driver', 'amd driver', 'pc build', 'custom pc', 'windows activation',
      'office 365 admin', 'microsoft 365 admin', 'aws certification', 'azure certification', 'comptia', 'network+',
      'security+', 'ccna', 'it help', 'tech tips', 'release notes', 'source control', 'merge conflict', 'best laptop',
      'budget laptop', 'laptop under',
    ],
    keywords: [
      'code', 'coding', 'developer', 'development', 'software', 'programming', 'program', 'javascript',
      'typescript', 'python', 'java', 'kotlin', 'swift', 'golang', 'rust', 'ruby', 'php', 'sql', 'html', 'css',
      'sass', 'react', 'reactjs', 'nextjs', 'next.js', 'vue', 'vuejs', 'angular', 'svelte', 'node', 'nodejs',
      'express', 'django', 'flask', 'fastapi', 'spring', 'laravel', 'tailwind', 'bootstrap', 'jquery', 'graphql',
      'rest', 'api', 'json', 'yaml', 'xml', 'regex', 'git', 'github', 'gitlab', 'docker', 'kubernetes', 'k8s',
      'container', 'server', 'serverless', 'backend', 'frontend', 'full stack', 'fullstack', 'database', 'postgres',
      'postgresql', 'mysql', 'mongo', 'mongodb', 'redis', 'sqlite', 'webhook', 'webhooks', 'websocket', 'websockets',
      'oauth', 'jwt', 'authentication', 'deployment', 'deploy', 'hosting', 'domain name', 'dns', 'cdn', 'caching',
      'debug', 'debugging', 'refactor', 'refactoring', 'compiler', 'runtime', 'framework', 'library', 'repository',
      'branch', 'merge', 'commit', 'terminal', 'shell', 'bash', 'zsh', 'powershell', 'linux', 'ubuntu', 'debian',
      'fedora', 'arch linux', 'windows', 'macos', 'virtual machine', 'virtualization', 'vmware', 'virtualbox',
      'proxmox', 'synology', 'nas', 'router', 'firewall', 'vpn', 'proxy', 'ethernet', 'wifi', 'wi-fi', 'bluetooth',
      'usb', 'hdmi', 'cpu', 'gpu', 'ram', 'ssd', 'hdd', 'laptop', 'desktop', 'pc', 'computer', 'troubleshooting',
      'install', 'installation', 'uninstall', 'update', 'upgrade', 'backup', 'restore', 'virus', 'malware',
      'ransomware', 'phishing', 'encryption', 'password manager', 'network', 'networking', 'subnet', 'tcp', 'udp',
      'http', 'https', 'ssl', 'tls', 'certificate', 'ssh', 'ftp', 'sftp', 'port', 'ports', 'ip', 'ipv4', 'ipv6',
      'vlan', 'ticket', 'tickets', 'helpdesk', 'jira', 'confluence', 'sprint', 'agile', 'scrum',
    ],
  },
  {
    key: 'learning',
    label: 'Learning',
    color: 'purple',
    priority: 84,
    description: 'Courses, tutorials, lectures, study material and research.',
    example: 'Coursera, Khan Academy, tutorials, lecture notes',
    domains: [
      'coursera.org', 'udemy.com', 'edx.org', 'khanacademy.org', 'brilliant.org', 'quizlet.com', 'duolingo.com',
      'codecademy.com', 'freecodecamp.org', 'ocw.mit.edu', 'classcentral.com', 'futurelearn.com', 'pluralsight.com',
      'datacamp.com', 'udacity.com', 'skillshare.com', 'masterclass.com', 'linkedin.com/learning', 'socratic.org',
      'chegg.com', 'coursehero.com', 'studocu.com', 'quizizz.com', 'kahoot.com', 'ankiweb.net', 'mathway.com',
      'wolframalpha.com', 'arxiv.org', 'scholar.google.com', 'wikipedia.org', 'wikiwand.com', 'ted.com',
      'britannica.com', 'openstax.org', 'libretexts.org', 'physicsclassroom.com', 'mathsisfun.com', 'purplemath.com',
      'sparknotes.com', 'cliffsnotes.com', 'researchgate.net', 'semanticscholar.org', 'jstor.org',
      'sciencedirect.com', 'ncbi.nlm.nih.gov', 'pubmed.ncbi.nlm.nih.gov', 'frontiersin.org', 'paperswithcode.com',
    ],
    urlPatterns: ['/courses/', '/course/', '/learn/', '/lessons/', '/lesson/', '/tutorial/', '/tutorials/', '/curriculum/'],
    strong: [
      'tutorial', 'tutorials', 'crash course', 'full course', 'masterclass', 'master class', 'lecture', 'lectures',
      'lesson', 'lessons', 'study guide', 'exam prep', 'exam preparation', 'practice exam', 'practice test', 'final exam',
      'midterm', 'syllabus', 'curriculum', 'coursework', 'homework help', 'learn how', 'how to learn', 'learn to',
      'full tutorial', 'online course', 'free course', 'certification course', 'certification training', 'bootcamp',
      'english lesson', 'math lesson', 'science lesson', 'language learning', 'learn spanish', 'learn french',
      'learn japanese', 'learn korean', 'learn german', 'learn english', 'study tips', 'study with me', 'revision notes',
    ],
    keywords: [
      'course', 'courses', 'class', 'classes', 'study', 'studying', 'learn', 'learning', 'education', 'educational',
      'student', 'students', 'teacher', 'professor', 'school', 'college', 'university', 'academy', 'degree', 'major',
      'subject', 'exam', 'exams', 'quiz', 'quizzes', 'test', 'tests', 'notes', 'flashcards', 'textbook', 'reading',
      'literature', 'history', 'geography', 'biology', 'chemistry', 'physics', 'mathematics', 'math', 'algebra',
      'geometry', 'calculus', 'statistics', 'probability', 'economics', 'psychology', 'philosophy', 'sociology',
      'political science', 'english', 'spanish', 'french', 'japanese', 'korean', 'german', 'chinese', 'language',
      'grammar', 'vocabulary', 'writing', 'essay', 'research', 'thesis', 'dissertation', 'how to', 'drawing',
      'painting', 'sketching', 'solve', 'solution', 'equation', 'formula', 'derivation', 'proof', 'theorem', 'science',
      'scientific', 'engineering', 'lecture notes', 'revision', 'memorize', 'memory', 'productivity', 'note taking',
      'for beginners', 'beginner', 'step by step', 'from scratch', 'complete guide', 'explained',
      'introduction', 'intro', 'basics', 'fundamentals', 'deep dive', 'chess',
    ],
  },
  {
    key: 'music',
    label: 'Music',
    color: 'pink',
    priority: 87,
    description: 'Songs, albums, playlists, artists and music players.',
    example: 'Spotify, YouTube music videos, SoundCloud, lyrics',
    domains: [
      'music.youtube.com', 'open.spotify.com', 'spotify.com', 'music.apple.com', 'soundcloud.com', 'bandcamp.com',
      'deezer.com', 'tidal.com', 'pandora.com', 'last.fm', 'genius.com', 'musixmatch.com', 'azlyrics.com',
      'ultimate-guitar.com', 'chordify.net', 'songsterr.com', 'beatport.com', 'audiomack.com', 'mixcloud.com',
      'hypem.com', 'musicbrainz.org', 'discogs.com',
    ],
    urlPatterns: [],
    strong: [
      'official music video', 'official audio', 'official video', 'lyric video', 'lyrics video', 'music video',
      'full album', 'live concert', 'live performance', 'song lyrics', 'new album', 'new song', 'latest song',
      'top songs', 'billboard hot 100', 'music playlist', 'album review', 'song review', 'guitar tabs', 'remix',
      'acoustic version', 'live session', 'tiny desk concert', 'npr music', 'vevo', 'guitar', 'piano',
    ],
    keywords: [
      'song', 'songs', 'music', 'album', 'albums', 'playlist', 'playlists', 'ep', 'single', 'track', 'tracks',
      'artist', 'band', 'singer', 'rapper', 'vocalist', 'lyrics', 'concert', 'festival', 'tour', 'live', 'cover',
      'acoustic', 'melody', 'chord', 'chords', 'drums', 'bass', 'beat', 'beats', 'producer',
      'spotify', 'soundcloud', 'hip hop', 'hip-hop', 'rap', 'pop', 'rock', 'jazz', 'classical', 'r&b', 'country music',
      'edm', 'electronic music', 'k-pop', 'j-pop', 'afrobeats', 'indie', 'metal', 'punk', 'lo-fi', 'lofi', 'ost',
      'soundtrack', 'melodic', 'remix', 'remixed',
    ],
  },
  {
    key: 'ai',
    label: 'AI Tools',
    color: 'cyan',
    priority: 78,
    description: 'AI chat apps, image and video generators, models and prompts.',
    example: 'ChatGPT, Claude, Gemini, Midjourney, Hugging Face',
    domains: [
      'chatgpt.com', 'chat.openai.com', 'platform.openai.com', 'claude.ai', 'console.anthropic.com',
      'gemini.google.com', 'aistudio.google.com', 'perplexity.ai', 'grok.com', 'deepseek.com', 'chat.deepseek.com',
      'poe.com', 'huggingface.co', 'midjourney.com', 'runwayml.com', 'suno.com', 'elevenlabs.io', 'cursor.com',
      'v0.dev', 'bolt.new', 'lovable.dev', 'replicate.com', 'together.ai', 'openrouter.ai', 'ollama.com',
      'lmstudio.ai', 'copilot.microsoft.com', 'copilot.github.com', 'character.ai', 'civitai.com', 'leonardo.ai',
      'klingai.com', 'fireflies.ai', 'otter.ai',
    ],
    urlPatterns: [],
    strong: [
      'chatgpt', 'chat gpt', 'openai', 'anthropic', 'claude ai', 'claude code', 'claude 3', 'claude 4', 'claude opus',
      'claude sonnet', 'google gemini', 'gemini ai', 'midjourney', 'stable diffusion', 'generative ai', 'gen ai',
      'large language model', 'large language models', 'language model', 'language models', 'machine learning',
      'deep learning', 'neural network', 'neural networks', 'prompt engineering', 'ai chatbot', 'ai chatbots',
      'ai assistant', 'ai assistants', 'ai agent', 'ai agents', 'ai coding', 'ai image generator',
      'ai video generator', 'text to image', 'text-to-image', 'hugging face', 'huggingface', 'lm studio',
      'retrieval augmented generation', 'fine-tuning', 'fine tuning', 'rag pipeline', 'perplexity ai',
      'github copilot', 'cursor ai', 'windsurf ai', 'llm', 'llms', 'ai tools', 'ai tool', 'ai apps', 'ai app',
      'ai software', 'best ai',
    ],
    keywords: [
      'ai', 'artificial intelligence', 'machine learning', 'deep learning', 'gpt', 'gpt-4', 'gpt-5', 'chatbots',
      'chatbot', 'agent', 'agents', 'agentic', 'prompt', 'prompts', 'claude', 'gemini', 'copilot', 'diffusion',
      'generative', 'neural', 'transformer', 'transformers', 'embedding', 'embeddings', 'vector database', 'rag',
      'fine-tune', 'inference', 'token', 'tokens', 'context window', 'ollama', 'openrouter', 'perplexity', 'grok',
      'deepseek', 'mistral', 'llama', 'qwen', 'vibe coding', 'sora', 'runway', 'elevenlabs', 'suno',
    ],
  },
  {
    key: 'shopping',
    label: 'Shopping',
    color: 'green',
    priority: 86,
    description: 'Stores, products, carts, orders and deals.',
    example: 'Amazon, eBay, Etsy, store product pages and carts',
    domains: [
      'amazon.com', 'amazon.co.uk', 'amazon.ca', 'amazon.de', 'amazon.fr', 'amazon.in', 'amazon.com.au',
      'amazon.co.jp', 'amazon.it', 'amazon.es', 'amazon.com.mx', 'amazon.nl', 'amazon.se', 'amazon.sg',
      'amazon.ae', 'amazon.sa', 'amazon.com.br', 'amazon.com.tr', 'amazon.pl', 'amazon.eg', 'ebay.com',
      'ebay.co.uk', 'ebay.ca', 'ebay.com.au', 'ebay.de', 'ebay.fr', 'ebay.it', 'ebay.es', 'walmart.com',
      'walmart.ca', 'target.com', 'bestbuy.com', 'bestbuy.ca', 'etsy.com', 'aliexpress.com', 'shein.com',
      'temu.com', 'wayfair.com', 'wayfair.ca', 'ikea.com', 'homedepot.com', 'lowes.com', 'costco.com',
      'samsclub.com', 'newegg.com', 'bhphotovideo.com', 'adorama.com', 'microcenter.com', 'nike.com',
      'adidas.com', 'zara.com', 'uniqlo.com', 'hm.com', 'asos.com', 'zalando.com', 'sephora.com', 'ulta.com',
      'rei.com', 'chewy.com', 'macys.com', 'nordstrom.com', 'kohls.com', 'argos.co.uk', 'flipkart.com',
      'myntra.com', 'ajio.com', 'meesho.com', 'lazada.com', 'lazada.sg', 'shopee.com', 'mercadolibre.com',
      'trendyol.com', 'bol.com', 'otto.de', 'stockx.com', 'goat.com', 'depop.com', 'poshmark.com', 'vinted.com',
      'offerup.com', 'craigslist.org', 'facebook.com/marketplace',
    ],
    urlPatterns: ['/cart', '/checkout', '/dp/', '/product/', '/products/', '/listing/', '/collections/', '/shop/', '/bag'],
    strong: [
      'add to cart', 'add to bag', 'shopping cart', 'shopping bag', 'buy now', 'checkout', 'free shipping',
      'in stock', 'out of stock', 'customer reviews', 'deal of the day', 'coupon code', 'promo code',
      'discount code', 'order summary', 'track order', 'track package', 'price drop', 'for sale', 'on sale',
      'shop now', 'limited edition', 'best seller', 'best sellers',
    ],
    keywords: [
      'shop', 'shopping', 'store', 'buy', 'purchase', 'cart', 'checkout', 'order', 'orders', 'price', 'prices',
      'deal', 'deals', 'discount', 'sale', 'coupon', 'product', 'products', 'shipping', 'delivery', 'size', 'brand',
      'amazon', 'ebay', 'walmart', 'target', 'etsy', 'aliexpress', 'shein', 'temu', 'wayfair', 'ikea', 'costco',
      'newegg', 'nike', 'adidas', 'zara', 'uniqlo', 'sephora', 'ulta', 'chewy', 'argos', 'flipkart', 'myntra',
      'ajio', 'meesho', 'lazada', 'shopee', 'mercado libre', 'trendyol', 'otto', 'bol.com', 'zalando', 'asos',
      'h&m', 'macy\'s', 'nordstrom', 'kohls', 'home depot', 'lowe\'s', 'micro center', 'microcenter', 'unboxing',
      'review', 'reviews',
    ],
  },
  {
    key: 'finance',
    label: 'Finance',
    color: 'yellow',
    priority: 94,
    description: 'Banking, investing, taxes, budgeting and invoicing.',
    example: 'Bank accounts, trading apps, tax filings, invoices',
    domains: [
      'paypal.com', 'venmo.com', 'cash.app', 'wise.com', 'revolut.com', 'stripe.com', 'squareup.com', 'coinbase.com',
      'binance.com', 'kraken.com', 'crypto.com', 'robinhood.com', 'webull.com', 'fidelity.com', 'schwab.com',
      'vanguard.com', 'tdameritrade.com', 'etrade.com', 'interactivebrokers.com', 'tradingview.com', 'investing.com',
      'finance.yahoo.com', 'marketwatch.com', 'bloomberg.com', 'cnbc.com', 'fool.com', 'seekingalpha.com',
      'morningstar.com', 'nerdwallet.com', 'bankrate.com', 'creditkarma.com', 'experian.com', 'equifax.com',
      'transunion.com', 'annualcreditreport.com', 'mint.intuit.com', 'quickbooks.intuit.com', 'turbotax.intuit.com',
      'lendingtree.com', 'rocketmortgage.com', 'better.com', 'ally.com', 'chase.com', 'bankofamerica.com',
      'wellsfargo.com', 'capitalone.com', 'citi.com', 'citibank.com', 'usbank.com', 'pnc.com', 'td.com', 'truist.com',
      'discover.com', 'americanexpress.com', 'amex.com', 'usaa.com', 'navyfederal.org', 'n26.com', 'monzo.com',
      'starlingbank.com', 'barclays.co.uk', 'hsbc.com', 'lloydsbank.com', 'natwest.com', 'santander.com',
      'hdfcbank.com', 'icicibank.com', 'axisbank.com', 'sbi.co.in', 'paytm.com', 'phonepe.com', 'groww.in',
      'zerodha.com', 'upstox.com', 'policybazaar.com',
    ],
    urlPatterns: [],
    strong: [
      'bank account', 'savings account', 'checking account', 'credit score', 'credit report', 'credit card',
      'debit card', 'stock market', 'stock price', 'share price', 'mutual fund', 'index fund', 'index funds', 'etf',
      'etfs', 'roth ira', '401k', '401(k)', 'retirement account', 'personal finance', 'financial planning',
      'tax return', 'tax refund', 'income tax', 'tax bracket', 'capital gains', 'interest rate', 'interest rates',
      'mortgage rate', 'mortgage rates', 'refinance', 'auto loan', 'student loan', 'loan payment', 'portfolio tracker',
      'net worth', 'emergency fund', 'emergency savings', 'balance transfer', 'bank statement', 'routing number',
      'wire transfer', 'expense report', 'profit and loss', 'cash flow', 'balance sheet', 'invoice', 'invoices',
      'payroll', 'quickbooks', 'turbotax', 'irs', 'hmrc', 'stock analysis', 'crypto wallet', 'bitcoin price',
      'ethereum price',
    ],
    keywords: [
      'bank', 'banking', 'savings', 'checking', 'invest', 'investing', 'investment', 'investments', 'stock', 'stocks',
      'shares', 'equity', 'portfolio', 'brokerage', 'broker', 'dividend', 'dividends', 'bond', 'bonds', 'fund', 'funds',
      'money', 'finance', 'financial', 'budget', 'budgeting', 'expense', 'expenses', 'income', 'salary', 'paycheck',
      'tax', 'taxes', 'vat', 'gst', 'receipt', 'receipts', 'bill', 'bills', 'billing', 'payment', 'payments', 'transfer',
      'deposit', 'withdrawal', 'loan', 'loans', 'mortgage', 'rent', 'debt', 'credit', 'debit', 'interest', 'apr', 'ira',
      'roth', 'retirement', 'pension', 'insurance', 'premium', 'claim', 'crypto', 'cryptocurrency', 'bitcoin',
      'ethereum', 'solana', 'blockchain', 'nft', 'wallet', 'defi', 'forex', 'trading', 'trader', 'fintech', 'paypal',
      'venmo', 'stripe', 'wise', 'revolut', 'cash app', 'coinbase', 'robinhood', 'fidelity', 'vanguard', 'schwab',
      'chase', 'bank of america', 'wells fargo', 'capital one', 'citi', 'amex', 'american express', 'discover', 'mint',
      'nerdwallet', 'credit karma', 'experian', 'equifax', 'transunion', 'turbotax', 'ynab', 'dave ramsey',
      'bloomberg', 'cnbc', 'marketwatch', 'yahoo finance', 'wall street', 'nasdaq', 'dow jones', 's&p 500', 's&p500',
      'ftse', 'nifty', 'sensex',
    ],
  },
  {
    key: 'news',
    label: 'News',
    color: 'red',
    priority: 74,
    description: 'News outlets, live coverage, politics and current events.',
    example: 'BBC, Reuters, NYT, CNN, Google News',
    domains: [
      'nytimes.com', 'washingtonpost.com', 'wsj.com', 'theguardian.com', 'bbc.com', 'bbc.co.uk', 'cnn.com',
      'reuters.com', 'apnews.com', 'npr.org', 'politico.com', 'axios.com', 'usatoday.com', 'latimes.com', 'time.com',
      'newsweek.com', 'thehill.com', 'aljazeera.com', 'dw.com', 'france24.com', 'news.sky.com',
      'independent.co.uk', 'telegraph.co.uk', 'economist.com', 'businessinsider.com', 'insider.com', 'foxnews.com',
      'msnbc.com', 'abcnews.go.com', 'cbsnews.com', 'nbcnews.com', 'news.yahoo.com', 'news.google.com',
      'huffpost.com', 'buzzfeednews.com', 'vox.com', 'vice.com', 'slate.com', 'salon.com', 'thedailybeast.com',
      'motherjones.com', 'nationalreview.com', 'theatlantic.com', 'newyorker.com', 'vanityfair.com', 'nypost.com',
      'nydailynews.com', 'chicagotribune.com', 'bostonglobe.com', 'sfchronicle.com', 'dallasnews.com',
      'seattletimes.com', 'news.com.au', 'smh.com.au', 'theage.com.au', 'abc.net.au', 'cbc.ca', 'globalnews.ca',
      'ctvnews.ca', 'timesofindia.indiatimes.com', 'thehindu.com', 'indianexpress.com', 'hindustantimes.com',
      'ndtv.com', 'news18.com', 'firstpost.com', 'scroll.in', 'thewire.in', 'dawn.com', 'tribune.com.pk',
      'straitstimes.com', 'channelnewsasia.com', 'scmp.com', 'japantimes.co.jp', 'koreatimes.co.kr', 'haaretz.com',
      'timesofisrael.com', 'jpost.com', 'gulfnews.com', 'arabnews.com', 'alarabiya.net', 'africanews.com',
      'punchng.com', 'premiumtimesng.com',
    ],
    urlPatterns: [],
    strong: [
      'breaking news', 'latest news', 'top stories', 'live updates', 'world news', 'local news', 'national news',
      'news update', 'news today', 'daily briefing', 'morning briefing', 'evening briefing', 'press conference',
      'press release', 'white house', 'kremlin', 'prime minister', 'foreign minister', 'supreme court', 'high court',
      'election results', 'exit poll', 'ceasefire', 'peace talks', 'weather warning', 'storm warning', 'earthquake',
      'wildfire', 'shooting', 'stabbing', 'terror attack', 'protest', 'protests', 'court ruling', 'sentenced',
      'indicted', 'impeachment', 'parliament', 'congress', 'senate', 'house of representatives', 'united nations',
      'nato', 'sanctions', 'tariffs', 'trade war', 'border crisis', 'immigration policy', 'public health', 'outbreak',
      'pandemic', 'election', 'elections', 'campaign trail', 'exit polls', 'vote count', 'referendum', 'coup',
      'military strike', 'airstrike', 'drone strike', 'hostage', 'rescue operation',
    ],
    keywords: [
      'news', 'breaking', 'report', 'reports', 'reported', 'announced', 'announces', 'announcement', 'statement',
      'minister', 'president', 'government', 'politics', 'political', 'policy', 'economy', 'economic', 'inflation',
      'recession', 'gdp', 'unemployment', 'crime', 'police', 'court', 'trial', 'judge', 'law', 'laws', 'bill',
      'parliament', 'election', 'vote', 'voters', 'campaign', 'protest', 'war', 'conflict', 'military', 'army', 'navy',
      'diplomacy', 'sanctions', 'tariff', 'tariffs', 'trade', 'immigration', 'border', 'refugee', 'climate', 'weather',
      'storm', 'flood', 'earthquake', 'wildfire', 'hospital', 'virus', 'world', 'global', 'international', 'local',
      'city', 'analysis', 'opinion', 'editorial', 'column', 'exclusive', 'investigation', 'journalist', 'reporter',
      'correspondent', 'media', 'press', 'headline', 'headlines', 'top story', 'live', 'latest', 'update', 'updates',
    ],
  },
  {
    key: 'social',
    label: 'Social',
    color: 'grey',
    priority: 72,
    description: 'Social networks, feeds, chats and community threads.',
    example: 'X, Reddit, Instagram, Facebook, LinkedIn feed',
    domains: [
      'x.com', 'twitter.com', 'reddit.com', 'redd.it', 'facebook.com', 'instagram.com', 'tiktok.com', 'threads.net',
      'threads.com', 'bsky.app', 'mastodon.social', 'mastodon.online', 'discord.com', 'discord.gg',
      'web.whatsapp.com', 'whatsapp.com', 'web.telegram.org', 'telegram.org', 'snapchat.com', 'pinterest.com', 'pin.it',
      'tumblr.com', 'linkedin.com', 'quora.com', 'nextdoor.com', 'meetup.com', 'bereal.com', 'clubhouse.com', 'vk.com',
      'weibo.com', 'xiaohongshu.com', 'line.me', 'wechat.com',
    ],
    urlPatterns: [],
    strong: [
      'tweet', 'tweets', 'retweet', 'subreddit', 'upvote', 'downvote', 'followers', 'following', 'social media',
      'hashtag', 'hashtags', 'viral tweet', 'friend request', 'direct message', 'group chat', 'discord server', 'meme',
      'memes',
    ],
    keywords: ['post', 'posts', 'comment', 'comments', 'profile', 'feed', 'thread', 'threads', 'dm', 'dms', 'chat'],
  },
  {
    key: 'travel',
    label: 'Travel',
    color: 'cyan',
    priority: 92,
    description: 'Flights, stays, itineraries and trip planning.',
    example: 'Booking.com, Airbnb, flights, travel guides',
    domains: [
      'booking.com', 'airbnb.com', 'airbnb.co.uk', 'expedia.com', 'kayak.com', 'skyscanner.com', 'skyscanner.net',
      'tripadvisor.com', 'hotels.com', 'vrbo.com', 'hopper.com', 'agoda.com', 'trivago.com', 'marriott.com',
      'hilton.com', 'hyatt.com', 'ihg.com', 'wyndhamhotels.com', 'delta.com', 'united.com', 'aa.com', 'southwest.com',
      'jetblue.com', 'alaskaair.com', 'ryanair.com', 'easyjet.com', 'lufthansa.com', 'emirates.com', 'qatarairways.com',
      'britishairways.com', 'airfrance.com', 'klm.com', 'turkishairlines.com', 'singaporeair.com', 'ana.co.jp',
      'qantas.com', 'aircanada.com', 'trainline.com', 'omio.com', 'rome2rio.com', 'amtrak.com', 'irctc.co.in',
      'flighty.com', 'flightradar24.com', 'seatguru.com', 'travel.state.gov', 'lonelyplanet.com', 'nomadicmatt.com',
    ],
    urlPatterns: [],
    strong: [
      'things to do', 'where to stay', 'travel guide', 'travel itinerary', 'road trip', 'city guide',
      'vacation rental', 'flight booking', 'flight deals', 'cheap flights', 'hotel deals', 'book a flight',
      'book a hotel', 'boarding pass', 'rental car', 'travel insurance', 'travel tips', 'travel vlog', 'visa application',
      'tourist visa', 'passport renewal', 'points and miles', 'airline miles', 'carry on', 'packing list',
    ],
    keywords: [
      'flight', 'flights', 'airfare', 'airline', 'airlines', 'airport', 'hotel', 'hotels', 'hostel', 'hostels',
      'resort', 'resorts', 'airbnb', 'vrbo', 'booking', 'reservation', 'itinerary', 'trip', 'trips', 'travel',
      'traveling', 'travelling', 'vacation', 'holiday', 'holidays', 'tour', 'tours', 'tourism', 'tourist',
      'sightseeing', 'destination', 'destinations', 'backpacking', 'cruise', 'cruises', 'train', 'trains', 'rail', 'bus',
      'rental', 'car rental', 'visa', 'passport', 'luggage', 'check-in', 'boarding', 'layover', 'transit', 'city break',
      'beach', 'island', 'mountains', 'adventure', 'expedia', 'kayak', 'skyscanner', 'tripadvisor', 'hopper', 'agoda',
      'trivago', 'marriott', 'hilton', 'hyatt', 'delta', 'united airlines', 'american airlines', 'southwest',
      'jetblue', 'ryanair', 'easyjet', 'lufthansa', 'emirates', 'qatar airways',
    ],
  },
  {
    key: 'food',
    label: 'Recipes',
    color: 'orange',
    priority: 90,
    description: 'Recipes, cooking videos, baking and meal ideas.',
    example: 'Allrecipes, Serious Eats, recipe blogs, cooking videos',
    domains: [
      'allrecipes.com', 'seriouseats.com', 'epicurious.com', 'bonappetit.com', 'foodnetwork.com', 'delish.com',
      'tasteofhome.com', 'yummly.com', 'food52.com', 'simplyrecipes.com', 'skinnytaste.com', 'budgetbytes.com',
      'kingarthurbaking.com', 'recipetineats.com', 'bbcgoodfood.com', 'food.com', 'thekitchn.com', 'loveandlemons.com',
      'cookieandkate.com', 'minimalistbaker.com', 'halfbakedharvest.com', 'sallysbakingaddiction.com', 'tasty.co',
      'munchery.com', 'hellofresh.com', 'blueapron.com', 'doordash.com', 'ubereats.com', 'grubhub.com',
      'swiggy.com', 'zomato.com', 'yelp.com', 'opentable.com',
    ],
    urlPatterns: ['/recipe/', '/recipes/'],
    strong: [
      'recipe', 'recipes', 'ingredients', 'how to cook', 'how to bake', 'meal prep', 'meal plan', 'dinner ideas',
      'lunch ideas', 'breakfast ideas', 'air fryer', 'slow cooker', 'instant pot', 'cookbook', 'food blog',
      'restaurant review', 'comfort food', 'one pot', '30 minute meal', 'easy dinner', 'easy recipe', 'cake recipe',
      'chicken recipe', 'pasta recipe', 'soup recipe', 'dessert recipe', 'what i eat in a day', 'cooking', 'bake',
      'baking', 'cook', 'dinner', 'lunch', 'breakfast', 'brunch', 'dessert', 'desserts', 'pasta', 'pizza', 'burger',
      'tacos', 'soup', 'salad', 'sandwich', 'cake', 'cookies', 'brownies', 'pancakes', 'curry', 'noodles', 'bread',
      'steak', 'chicken', 'salmon', 'shrimp', 'chocolate', 'cheese', 'biryani', 'ramen', 'lasagna', 'dumplings',
    ],
    keywords: [
      'cook', 'cooking', 'bake', 'baking', 'baker', 'chef', 'food', 'foods', 'meal', 'meals', 'dinner', 'lunch',
      'breakfast', 'brunch', 'snack', 'snacks', 'dessert', 'desserts', 'appetizer', 'appetizers', 'main course',
      'side dish', 'sauce', 'marinade', 'roast', 'grill', 'grilling', 'bbq', 'barbecue', 'fry', 'fried', 'oven',
      'stovetop', 'simmer', 'boil', 'pasta', 'chicken', 'beef', 'pork', 'fish', 'salmon', 'shrimp', 'tofu',
      'vegetarian', 'vegan', 'keto', 'gluten-free', 'bread', 'sourdough', 'pizza', 'burger', 'tacos', 'curry', 'rice',
      'noodles', 'soup', 'salad', 'sandwich', 'cake', 'cookies', 'brownies', 'pie', 'pancakes', 'muffins', 'cuisine',
      'italian food', 'mexican food', 'indian food', 'chinese food', 'thai food', 'japanese food', 'korean food',
      'mediterranean food', 'restaurant', 'serving', 'tablespoon', 'teaspoon', 'mukbang', 'street food', 'biryani',
      'ramen', 'lasagna', 'risotto', 'dumplings', 'steak', 'chocolate', 'cheese', 'garlic', 'butter', 'flour',
      'simply recipes', 'allrecipes', 'serious eats', 'bon appetit', 'food network', 'tasty', 'yummly',
    ],
  },
  {
    key: 'health',
    label: 'Health',
    color: 'green',
    priority: 88,
    description: 'Fitness, workouts, nutrition, symptoms and wellbeing.',
    example: 'Workout plans, WebMD, Strava, mental health articles',
    domains: [
      'webmd.com', 'mayoclinic.org', 'healthline.com', 'clevelandclinic.org', 'who.int', 'cdc.gov', 'nhs.uk',
      'strava.com', 'myfitnesspal.com', 'whoop.com', 'peloton.com', 'garmin.com', 'fitbit.com', 'noom.com',
      'weightwatchers.com', 'ww.com', 'runkeeper.com', 'mapmyrun.com', 'bodybuilding.com', 'muscleandstrength.com',
      'stronglifts.com', 'yogajournal.com', 'headspace.com', 'calm.com', 'betterhelp.com', 'talkspace.com',
      'psychologytoday.com', 'nimh.nih.gov', 'medlineplus.gov', 'drugs.com', 'goodrx.com', 'zocdoc.com',
      'practo.com', '1mg.com', 'netmeds.com', 'pharmeasy.in', 'nutrition.gov', 'eatright.org', 'examine.com',
    ],
    urlPatterns: [],
    strong: [
      'mental health', 'physical health', 'weight loss', 'weight gain', 'muscle gain', 'build muscle', 'lose weight',
      'workout plan', 'workout routine', 'full body workout', 'home workout', 'gym routine', 'strength training',
      'fat loss', 'healthy eating', 'healthy diet', 'diet plan', 'symptoms', 'side effects', 'treatment options',
      'blood pressure', 'blood sugar', 'heart rate', 'heart disease', 'immune system', 'mental illness',
      'anxiety disorder', 'panic attack', 'adhd', 'autism', 'diabetes', 'cancer', 'therapy', 'medication', 'dosage',
      'pregnancy', 'sleep apnea', 'calorie deficit', 'protein intake', 'intermittent fasting', 'yoga routine',
      'running plan', 'marathon training', 'beginner workout', 'doctor visit', 'health check', 'checkup', 'vaccine',
      'vaccination', 'yoga', 'workout', 'workouts', 'exercise', 'exercises', 'fitness', 'gym', 'pilates', 'meditation',
      'mindfulness', 'cardio', 'nutrition', 'diet',
    ],
    keywords: [
      'health', 'healthy', 'healthcare', 'fitness', 'fit', 'workout', 'workouts', 'exercise', 'exercises', 'gym',
      'training', 'strength', 'cardio', 'running', 'run', 'jogging', 'walking', 'steps', 'yoga', 'pilates',
      'stretching', 'mobility', 'meditation', 'mindfulness', 'breathing', 'sleep', 'diet', 'nutrition', 'nutrients',
      'vitamins', 'supplements', 'protein', 'calories', 'weight', 'muscle', 'body fat', 'bmi', 'anxiety', 'depression',
      'stress', 'stress management', 'therapist', 'counseling', 'doctor', 'physician', 'nurse', 'hospital', 'clinic',
      'symptom', 'pain', 'injury', 'recovery', 'rehab', 'physio', 'physical therapy', 'medicine', 'drug', 'drugs',
      'prescription', 'disease', 'illness', 'condition', 'disorder', 'heart', 'cholesterol', 'thyroid', 'hormones',
      'immune', 'allergy', 'asthma', 'migraine', 'fertility', 'skin care', 'skincare', 'acne', 'hair loss', 'dental',
      'teeth', 'eye health', 'webmd', 'mayo clinic', 'healthline', 'cleveland clinic', 'nhs', 'cdc', 'strava',
      'myfitnesspal', 'whoop', 'peloton', 'fitbit', 'garmin', 'noom', 'weight watchers',
    ],
  },
  {
    key: 'gaming',
    label: 'Gaming',
    color: 'purple',
    priority: 82,
    description: 'Video games, playthroughs, esports, mods and game news.',
    example: 'Steam, IGN, walkthroughs, game wikis',
    domains: [
      'store.steampowered.com', 'steampowered.com', 'steamcommunity.com', 'epicgames.com', 'twitch.tv', 'ign.com',
      'gamespot.com', 'pcgamer.com', 'polygon.com', 'kotaku.com', 'eurogamer.net', 'nexusmods.com', 'itch.io',
      'riotgames.com', 'playstation.com', 'xbox.com', 'nintendo.com', 'ea.com', 'ubisoft.com', 'rockstargames.com',
      'minecraft.net', 'roblox.com', 'leagueoflegends.com', 'blizzard.com', 'battle.net', 'wowhead.com',
      'gamefaqs.gamespot.com', 'speedrun.com', 'howlongtobeat.com', 'op.gg', 'u.gg', 'tracker.gg', 'fextralife.com',
      'game8.co', 'gamesradar.com', 'destructoid.com', 'rockpapershotgun.com', 'gamerant.com', 'thegamer.com',
      'dexerto.com', 'escapistmagazine.com', 'moddb.com', 'curseforge.com', 'spigotmc.org', 'bukkit.org',
    ],
    urlPatterns: [],
    strong: [
      'video game', 'video games', 'game pass', 'patch notes', 'boss fight', 'boss fights', 'speedrun', 'speedruns',
      'playthrough', 'walkthrough', 'let\'s play', 'lets play', 'gameplay', 'gaming setup', 'gaming pc', 'gaming laptop',
      'gaming chair', 'gaming mouse', 'gaming keyboard', 'easter egg', 'easter eggs', 'early access', 'dlc',
      'open world', 'battle royale', 'first person shooter', 'fps game', 'rpg game', 'mmorpg', 'esports', 'esport',
      'livestream', 'live stream', 'steam deck', 'nintendo switch', 'playstation 5', 'ps5', 'xbox series',
      'xbox series x', 'xbox series s', 'minecraft', 'fortnite', 'roblox', 'valorant', 'league of legends',
      'elden ring', 'zelda', 'pokemon', 'call of duty', 'gta', 'gta 6', 'grand theft auto', 'counter-strike',
      'counter strike', 'cs2', 'dota 2', 'overwatch', 'apex legends', 'pubg', 'free fire', 'bgmi', 'genshin impact',
      'honkai star rail', 'hollow knight', 'baldur\'s gate', 'cyberpunk 2077', 'god of war', 'spider-man', 'mario',
      'sonic', 'among us', 'rocket league', 'clash royale', 'clash of clans', 'pubg mobile', 'mobile legends',
      'world of warcraft', 'final fantasy', 'resident evil', 'silent hill', 'dark souls', 'bloodborne', 'sekiro',
      'witcher', 'red dead redemption', 'hogwarts legacy', 'starfield', 'helldivers', 'palworld', 'terraria',
      'stardew valley', 'the sims', 'sims 4', 'animal crossing', 'splatoon', 'kirby', 'metroid', 'halo', 'forza',
      'gran turismo', 'fifa', 'ea fc', 'madden', 'nba 2k', 'tekken', 'street fighter', 'mortal kombat', 'smash bros',
      'super smash',
    ],
    keywords: [
      'game', 'games', 'gaming', 'gamer', 'gamers', 'steam', 'xbox', 'playstation', 'ps4', 'ps5', 'nintendo',
      'switch', 'dlc', 'quest', 'quests', 'npc', 'fps', 'rpg', 'mmo', 'mmorpg', 'mod', 'mods', 'modding',
      'multiplayer', 'co-op', 'coop', 'pvp', 'pve', 'boss', 'raid', 'raids', 'dungeon', 'dungeons', 'loot', 'crafting',
      'esports', 'twitch', 'streamer', 'livestream', 'speedrun', 'walkthrough', 'playthrough', 'gameplay', 'ranked',
      'loadout', 'weapons', 'unlockables', 'trophies', 'achievements', 'controller', 'gamepad', 'arcade', 'board game',
      'board games', 'card game', 'card games',
    ],
  },
  {
    key: 'docs',
    label: 'Work & Docs',
    color: 'blue',
    priority: 96,
    description: 'Documents, spreadsheets, email, calendars and team tools.',
    example: 'Google Docs, Notion, Figma, Slack, Jira, email',
    domains: [
      'docs.google.com', 'sheets.google.com', 'slides.google.com', 'drive.google.com', 'forms.google.com',
      'calendar.google.com', 'mail.google.com', 'contacts.google.com', 'keep.google.com', 'sites.google.com',
      'notion.so', 'notion.site', 'notion.com', 'airtable.com', 'figma.com', 'canva.com', 'miro.com', 'lucid.app',
      'lucidchart.com', 'mural.co', 'office.com', 'microsoft365.com', 'sharepoint.com', 'onedrive.live.com',
      'onedrive.com', 'dropbox.com', 'box.com', 'trello.com', 'asana.com', 'clickup.com', 'monday.com',
      'basecamp.com', 'smartsheet.com', 'coda.io', 'atlassian.net', 'slack.com', 'zoom.us', 'teams.microsoft.com',
      'teams.live.com', 'calendly.com', 'docusign.com', 'hellosign.com', 'dropboxsign.com', 'evernote.com',
      'todoist.com', 'todo.microsoft.com', 'linear.app', 'height.app', 'shortcut.com', 'loom.com', 'outlook.live.com',
      'outlook.office.com', 'outlook.office365.com', 'mail.yahoo.com', 'mail.zoho.com',
    ],
    urlPatterns: [],
    strong: [
      'google docs', 'google sheets', 'google slides', 'google drive', 'meeting notes', 'project plan',
      'project tracker', 'status report', 'weekly report', 'presentation', 'spreadsheet', 'spreadsheets', 'slide deck',
      'design file', 'design system', 'figma', 'canva', 'notion', 'confluence', 'jira', 'trello', 'asana', 'clickup',
      'monday.com', 'airtable', 'sharepoint', 'one drive', 'onedrive', 'google calendar', 'microsoft teams',
      'zoom meeting', 'slack', 'miro', 'lucidchart', 'mural', 'task board', 'kanban board', 'sprint board', 'roadmap',
      'product roadmap', 'requirements doc', 'prd', 'design doc', 'rfc', 'meeting agenda', 'minutes of meeting',
      'action items', 'action item', 'statement of work', 'scope of work', 'project brief', 'creative brief',
      'marketing plan', 'content calendar', 'editorial calendar', 'social media calendar',
    ],
    keywords: [
      'document', 'documents', 'doc', 'docs', 'excel', 'sheet', 'sheets', 'slides', 'presentations', 'deck', 'notes',
      'note', 'agenda', 'minutes', 'proposal', 'proposals', 'contract', 'contracts', 'report', 'reports', 'brief',
      'plan', 'planner', 'template', 'templates', 'tracker', 'board', 'task', 'tasks', 'project', 'projects', 'milestone',
      'deadline', 'workflow', 'process', 'sop', 'wiki', 'knowledge base', 'design', 'wireframe', 'mockup', 'prototype',
      'sprint', 'backlog', 'standup', 'retrospective', 'okr', 'okrs', 'kpi', 'kpis', 'calendar', 'schedule', 'meeting',
      'meetings', 'email', 'gmail', 'outlook', 'inbox', 'draft', 'drafts', 'memo', 'letter', 'form', 'forms', 'survey',
      'brainstorm',
    ],
  },
  {
    key: 'general',
    label: 'Videos',
    color: 'red',
    priority: 1,
    description: 'Other YouTube videos that do not fit a clear topic.',
    example: 'Vlogs, comedy, random clips and general YouTube videos',
    domains: [],
    urlPatterns: [],
    strong: [],
    keywords: [],
  },
];

export const BUILTIN_CATEGORIES = Object.freeze(CATEGORY_LIST);
export const BUILTIN_BY_KEY = Object.freeze(Object.fromEntries(CATEGORY_LIST.map((category) => [category.key, category])));

export function formatSubgroupTitle(parent, label) {
  const cleanLabel = cleanGroupTitle(label);
  if (!cleanLabel) return '';
  const cleanParent = cleanGroupTitle(parent);
  return cleanParent ? cleanGroupTitle(`${cleanParent} · ${cleanLabel}`) : cleanLabel;
}

export function describeGroup(key, settings = {}) {
  if (!key || typeof key !== 'string') return null;
  const disabled = new Set(Array.isArray(settings.disabledCategories) ? settings.disabledCategories : []);

  if (key.startsWith('builtin:') || key.startsWith('youtube:')) {
    const splitAt = key.indexOf(':');
    const scope = key.slice(0, splitAt);
    const categoryKey = key.slice(splitAt + 1);
    if (disabled.has(categoryKey)) return null;
    const category = BUILTIN_BY_KEY[categoryKey];
    if (!category) return null;
    let label = category.label;
    let titleCore = label;
    if (scope === 'youtube' && categoryKey === 'general') {
      label = 'Videos';
      titleCore = 'YouTube · Videos';
    } else if (scope === 'youtube') {
      titleCore = `YouTube · ${label}`;
    }
    return {
      key,
      scope,
      categoryKey,
      label,
      name: titleCore,
      color: category.color,
      title: titleCore,
      builtin: true,
    };
  }

  if (key.startsWith('custom:')) {
    const id = key.slice('custom:'.length);
    const groups = Array.isArray(settings.customGroups) ? settings.customGroups : [];
    const custom = groups.find((group) => group && group.id === id);
    if (!custom || !custom.label) return null;
    const color = GROUP_COLORS.includes(custom.color) ? custom.color : 'cyan';
    const title =
      settings.nestedGroups === true
        ? formatSubgroupTitle(custom.parent, custom.label)
        : custom.label;
    return {
      key,
      scope: 'custom',
      categoryKey: id,
      label: title,
      name: title,
      color,
      title,
      builtin: false,
    };
  }

  if (key.startsWith('learned:')) {
    if (settings.smartLearning === false) return null;
    const id = key.slice('learned:'.length);
    const groups = Array.isArray(settings.learnedGroups) ? settings.learnedGroups : [];
    const rule = groups.find((group) => group && group.id === id);
    if (!rule || !rule.title) return null;
    const color = GROUP_COLORS.includes(rule.color) ? rule.color : 'cyan';
    return {
      key,
      scope: 'learned',
      categoryKey: id,
      label: rule.title,
      name: rule.title,
      color,
      title: rule.title,
      builtin: false,
      learned: true,
    };
  }

  return null;
}

export function isTruncatedTitle(actualTitle, wantedTitle) {
  if (typeof actualTitle !== 'string' || typeof wantedTitle !== 'string') return false;
  if (!actualTitle || actualTitle.length >= wantedTitle.length) return false;
  if (actualTitle.length < 8) return false;
  return wantedTitle.startsWith(actualTitle);
}

const GROUP_TITLE_LIMIT = 32;
const EMOJI_PATTERN = new RegExp(
  '[\\p{Extended_Pictographic}\\p{Emoji_Presentation}\\p{Emoji_Modifier}\\p{Regional_Indicator}\\uFE0F\\u200D\\u20E3]',
  'gu',
);

// Group titles are plain text. Strip emoji, collapse spaces and cap the length.
export function cleanGroupTitle(value, limit = GROUP_TITLE_LIMIT) {
  return String(value ?? '')
    .replace(EMOJI_PATTERN, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, limit)
    .trim();
}

export function isCleanGroupTitle(value) {
  return typeof value === 'string' && value.length > 0 && value === cleanGroupTitle(value);
}
