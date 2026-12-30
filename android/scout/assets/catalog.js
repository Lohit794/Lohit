'use strict';
// Task, search aliases, free options, tips, official offers, community resources.
const C={};
function add(id,title,icon,keys,tools,tips,offers=[],discord){
 C[id]={id,title,icon,keys:(title+'|'+keys).split('|'),tools,tips,offers,discord};
}
add('yt','YouTube','play','youtube premium|youtu.be|yt|youtube.com|yt premium|youtube lite|youtube videos|watch videos|youtube shorts',[
 ['YouTube Free','With ads','Keep the same catalogue with ads. Some features require a plan.','www.youtube.com'],
 ['PeerTube','Open source','Watch videos hosted by independent communities. The catalogue is different.','joinpeertube.org/browse-content'],
 ['TED','Free','Watch expert talks, many with captions and transcripts.','www.ted.com/talks'],
 ['Khan Academy','Free','Study maths and science with video lessons and practice.','www.khanacademy.org']
],[
 ['Jump to a specific answer','Open the video description and tap Show transcript. Select a line to jump straight to that moment on videos with captions.','support.google.com/youtube/answer/15930243'],
 ['Skip a slow intro','Press and hold the player to play at 2× on supported videos. Release to return to normal speed.','support.google.com/youtube/answer/7509567'],
 ['Use less mobile data','Open You → Settings → Video quality preferences. Choose Data saver for mobile networks and Auto for Wi-Fi.','support.google.com/youtube/answer/91449']
],[
 ['Check your Google AI Pro benefits','Eligible paid subscribers in India can get Premium Lite. Look in Google One before paying twice.','support.google.com/googleone/answer/17101453?hl=en-IN'],
 ['Compare Premium Lite','If you mainly watch regular videos, check Lite. Ads can still appear on music, Shorts and while browsing.','support.google.com/youtube/answer/15968883'],
 ['Student discount','Full-time students at eligible institutions can apply. Verification is required each year.','support.google.com/youtube/answer/9158808'],
 ['Annual and household plans','Compare individual prepaid options. Household plans require members to live at the same address.','support.google.com/youtube/answer/16475192?hl=en-IN'],
 ['Your account offers','Check renewal prices and any trials you qualify for.','www.youtube.com/premium']
]);
add('ai','AI video generators','clapperboard','runway|runway ml|runwayml|pika|pika labs|flexclip|digen|vivago|hailuoai|pika ai|magiclight|lumen5|vidu studio|genmo|ltx video|decohere|artlist|kling|klingai|sora|veo|google flow|flow.google|labs.google|hailuo|minimax video|luma|lumalabs|dream machine|pixverse|invideo|in video ai|vidu|vidnoz|hedra|heygen|synthesia|d-id|kaiber|higgsfield|wan.video|ltx studio|ltxstudio|krea|haiper|openart|videogen|seedance|vizard|pollo|freepik video|generate a video|video creation|pippit|pictory|fliki|viggle|clipfly|mootion|video ai|ai video|video creator|video generation|generate videos|generate video|video maker|video generator|text to video|image to video|photo to video|animate images|animation generator|make ai videos|bing video creator|ai videos|ai generated videos',[
 ['Bing Video Creator','Limited free','Try a short clip with a Microsoft account. Availability and queue limits vary.','www.bing.com/images/create?ctype=video'],
 ['Runway','One-time credits','Try selected models. The free starting credits do not refill.','runwayml.com/pricing'],
 ['Adobe Firefly','Limited free','Check the free daily generations available in your account. Premium features cost credits.','www.adobe.com/in/products/firefly.html'],
 ['Pika','Free tier','Test an effect or animate an image. Check the current export and credit limits.','pika.art/pricing'],
 ['ComfyUI','Open source','Run supported video models locally on a capable computer. Hardware and model licences vary.','www.comfy.org/download']
],[
 ['Stretch a small allowance','Try one short shot at low resolution with one subject and one camera move. Choose your best take before increasing quality.'],
 ['Make a longer video','Generate only the shots that need motion. Join clips in a free editor and record narration separately.','www.adobe.com/express/feature/video/editor'],
 ['Test the export first','Download a sample and check the watermark, resolution and licence before a monetised upload.']
],[
 ['Runway starting credits','Try selected models on a one-time credit allocation.','help.runwayml.com/hc/en-us/articles/50404627334547-Free-plan-details'],
 ['Firefly daily generations','See which video and image features you can try today.','www.adobe.com/in/products/firefly.html']
],['Runway community','help.runwayml.com/hc/en-us/articles/37464713358099-Runway-Resources']);
add('music','Music streaming','music-2','spotify|spotify premium|apple music|amazon music|youtube music|music.youtube.com|gaana|jiosaavn|soundcloud|tidal|deezer|wynk|music app',[
 ['Spotify Free','With ads','Music with ads and playback restrictions.','www.spotify.com/in-en/free/'],
 ['YouTube Music','With ads','Free listening with some mobile playback limits.','music.youtube.com'],
 ['SoundCloud','Free selection','Hear independent artists and mixes. Some tracks need a plan.','soundcloud.com'],
 ['VLC','Open source','Play music files you own offline on Android.','www.videolan.org/vlc/download-android.html']
],[['Reduce data use','Lower streaming quality for mobile networks and keep higher quality for Wi-Fi.'],['Compare yearly costs','Include full-price months after a promotional period, then divide the total by twelve.']],[
 ['Spotify India plans','Check introductory and prepaid offers. Previous Premium use may affect eligibility.','www.spotify.com/in-en/premium/'],
 ['Student pricing','Enrolled students at eligible higher education institutions can apply for verification.','www.spotify.com/in-en/student/']
]);
add('design','Design & thumbnails','palette','canva|canva pro|adobe express|graphic design|poster maker|thumbnail maker|thumbnails|logo maker|graphic designer|banner maker|flyer maker|vista create|vistacreate|poster design',[
 ['Canva Free','Free tier','Use templates and assets without a Pro badge.','www.canva.com/'],
 ['Adobe Express','Free tier','Create posts, posters and thumbnails with free elements.','www.adobe.com/in/express/'],
 ['Photopea','With ads','Work with layers and PSD templates in a browser.','www.photopea.com'],
 ['Inkscape','Open source','Draw logos and export vector art on a computer.','inkscape.org']
],[['Make titles legible','Try one focal point and a short title. Zoom out to phone size to see if it still reads.'],['Avoid an export fee','Export an early draft. Replace any premium fonts, stock images or effects before finishing.']],[
 ['Canva for Education','Eligible school educators and their students can check access. College enrolment alone does not qualify.','www.canva.com/education/'],
 ['Canva Free','Compare the included features before starting a trial.','www.canva.com/pricing/']
]);
add('chat','AI assistants','bot','chatgpt|chat gpt|openai|gpt plus|chatgpt plus|gemini|perplexity|claude|copilot|grok|poe.com|deepseek|qwen|mistral|meta ai|chatbot|ai assistant|ai chat|ai search|ask ai|character.ai|notebooklm|ai writer',[
 ['ChatGPT','Free tier','Writing, explanations, files and images with usage limits.','chatgpt.com'],
 ['Gemini','Free tier','Everyday questions and study help with a Google account.','gemini.google.com'],
 ['Claude','Free tier','Summarise or revise documents with limited usage.','claude.ai'],
 ['Ollama','Local option','Use your own computer to run supported models. Check hardware requirements.','ollama.com']
],[['Get more useful tech help','Give your goal, phone model, exact error and previous attempts. Keep passwords and verification codes private.'],['Check changing details','Ask for an official source and date. Open the source before acting on subscription or product details.']],[
 ['ChatGPT Free','Compare current tools and usage caps before upgrading.','help.openai.com/en/articles/9275245-chatgpt-free-tier-faq'],
 ['Google AI plans','Check eligibility for trials, included apps and renewal fees.','one.google.com/about/google-ai-plans/']
],['OpenAI community','help.openai.com/en/articles/9092629-how-do-i-get-access-to-openais-discord-server']);
add('video','Video editors','film','capcut|cap cut|premiere pro|premiere rush|filmora|kinemaster|veed|descript|inshot|video editing|video editor|edit video|clipchamp|alight motion|davinci resolve|after effects|final cut pro|kapwing|opusclip|vlog editor|shorts editor|vn editor|splice app',[
 ['Adobe Express','Free tier','Trim clips, add titles and use free templates online.','www.adobe.com/express/feature/video/editor'],
 ['Clipchamp','Free tier','Browser editing with free assets. Best on desktop.','clipchamp.com/en/pricing/'],
 ['Kdenlive','Open source','Timeline editing, audio and effects on desktop.','kdenlive.org'],
 ['Shotcut','Open source','Edit local footage on a computer without a subscription.','shotcut.org']
],[['Edit smoothly','Use low-resolution proxy clips for the timeline, then export from the originals.'],['Check a short export','Test ten seconds to check watermark, sound sync and output quality.']],[['Start with free assets','Use free stock and templates in the online editor.','www.adobe.com/express/feature/video/editor']]);
add('photo','Photo editing','image','photoshop|adobe photoshop|lightroom|picsart|pixlr|photopea|snapseed|luminar|photo editor|edit photo|edit a photo|background removal|image editor|edit images|edit pictures|affinity photo|facetune|remini|remove.bg|remove background|background remover|image upscaler|photoroom',[
 ['Photopea','With ads','Edit PSDs and use masks and layers online.','www.photopea.com'],
 ['Adobe Express','Free tool','Remove backgrounds online. Saving may require sign-in.','www.adobe.com/express/feature/image/remove-background'],
 ['GIMP','Open source','Desktop retouching and compositing.','www.gimp.org'],
 ['Krita','Open source','Paint on a computer or supported Android tablet.','krita.org']
],[['Keep the original','Duplicate the layer before editing. Apply a mask to refine edges without permanently deleting pixels.']]);
add('image','AI image generators','wand-sparkles','midjourney|leonardo.ai|leonardo ai|adobe firefly|firefly|stable diffusion|dall e|dalle|ideogram|freepik|nightcafe|flux ai|image generator|generate images|create images|generate pictures|text to image|ai image|ai art|ai photo generator|imagen|playground ai|nano banana|dreamina|recraft|image generation|microsoft designer',[
 ['Bing Image Creator','Limited free','Generate images with a Microsoft account.','www.bing.com/images/create'],
 ['Adobe Firefly','Limited free','Try image creation with your available allowance.','www.adobe.com/in/products/firefly.html'],
 ['ChatGPT','Limited free','Create or edit images within your usage limits.','chatgpt.com']
],[['Add text separately','Ask for a composition with room for a title and add the lettering in a design tool.']],[],['Firefly community','helpx.adobe.com/firefly/web/get-started/learn-the-basics/adobe-firefly-faq.html']);
add('voice','Voice & narration','mic','elevenlabs|eleven labs|murf|play.ht|speechify|natural reader|text to voice|text to speech|voiceover|voice over|ai voice|voice generator|ai voice generator|tts|telugu voice|naturalreader|narakeet|lovo|voice maker|voicemaker|ai dubbing',[
 ['ElevenLabs','Limited free','Test personal narration. Check rights before commercial use.','elevenlabs.io/pricing'],
 ['Clipchamp','Free tool','Create a voiceover inside a video project.','clipchamp.com/en/features/ai-voice-over-generator/'],
 ['Audacity','Open source','Record and edit your own voice on desktop.','www.audacityteam.org']
],[['Test Telugu pronunciation','Try two sentences with a place name, a number and a pause. Listen before spending credits on a long script.']],[['ElevenLabs Free','Compare the free allowance with paid commercial licensing.','elevenlabs.io/pricing']]);
add('movies','Films & TV','tv','netflix|prime video|primevideo|amazon prime|hotstar|jiohotstar|jio hotstar|disney plus|disneyplus|zee5|sonyliv|sony liv|aha video|aha.video|aha|hulu|ott|movies|tv shows|streaming service|mx player|crunchyroll|movie streaming|watch tv|live tv|apple tv',[
 ['Amazon MX Player','With ads','Watch selected series and movies in India.','www.mxplayer.in'],
 ['YouTube','With ads','Find full films from official studios or broadcasters.','www.youtube.com'],
 ['JustWatch India','Free search','Filter a title by free or ad-supported services in India.','www.justwatch.com/in']
],[['Check your film first','Search the exact name and year. Some titles require a separate rental.','www.justwatch.com/in'],['Control Netflix data','Open My Netflix → Menu → App Settings → Cellular Data Usage. Try Save Data.','help.netflix.com/en/node/87']],[
 ['Airtel bundles','Compare your recharge benefits and validity before paying for streaming separately.','www.airtel.in/recharge-online'],
 ['Jio bundles','Check included OTT access, screens and redemption rules.','www.jio.com/selfcare/plans/mobility/prepaid-plans-list/'],
 ['Prime India','Check plan prices, video benefits and renewal dates.','www.amazon.in/prime']
]);

function more(id,title,icon,terms,rows,tip,offers=[],community){
 add(id,title,icon,terms,rows.split('|').map(s=>s.split('~')),[tip.split('~')],offers,community);
}
more('dev','Coding assistants','code-xml','github|github copilot|cursor|vscode|visual studio code|replit|codex|windsurf|bolt.new|lovable|ai coder|coding assistant|claude code|code editor|programming|code generation|ai coding|jetbrains|intellij',
'VS Code~Free~Desktop editor with extensions. AI quotas are separate.~code.visualstudio.com|GitHub Copilot~Free tier~Limited personal code suggestions and chats.~github.com/features/copilot/plans|VSCodium~Open source~Local editor built from the VS Code source.~vscodium.com',
'Spend fewer credits~Include one failing example, the exact error and your expected result. Keep API keys out of prompts.',[
 ['GitHub Student Developer Pack','Verified students can explore developer tools and partner deals.','education.github.com/pack'],
 ['JetBrains education','Eligible students and teachers can apply for educational licences.','www.jetbrains.com/community/education/']]);
more('office','Documents & spreadsheets','file-text','microsoft office|microsoft 365|excel|powerpoint|ms word|office 365|google docs|google sheets|word processor|spreadsheet|presentations|ppt maker|gamma.app|google workspace|office suite|wps office|wps',
'Microsoft 365 web~Free tier~Browser editions of Word, Excel and PowerPoint with an account.~www.microsoft.com/en-in/microsoft-365/free-office-online-for-the-web|Google Docs~Free tier~Write and collaborate with a Google account.~docs.google.com|LibreOffice~Open source~Office suite for offline use on a computer.~www.libreoffice.org',
'Check compatibility~Open a copy and review charts, formulas and page breaks before sending.',[['Office for education','Check whether your school or college email qualifies.','www.microsoft.com/en-in/education/products/office']]);
more('pdf','PDF tools','file-text','pdf|pdf editor|acrobat|smallpdf|ilovepdf|i love pdf|pdf converter|foxit|camscanner|document scanner|merge pdf|compress pdf',
'PDF24 Tools~Free web~Merge, split and compress online. Some tasks upload files.~tools.pdf24.org/en/|PDFsam Basic~Open source~Split or combine documents locally on desktop.~pdfsam.org/pdfsam-basic/|LibreOffice Draw~Open source~Edit simple PDFs locally. Complex layouts can shift.~www.libreoffice.org',
'Protect private files~Use an offline editor for ID or financial documents. Save a separate copy.');
more('storage','Cloud storage','cloud','google drive|drive.google.com|google one|icloud|onedrive|dropbox|mega.nz|file storage|google photos|box.com|pcloud|cloud backup|drive storage',
'Google Drive~Free tier~Storage shared with Photos and Gmail.~drive.google.com|OneDrive~Free tier~Sync files with a Microsoft account.~www.microsoft.com/en-in/microsoft-365/onedrive/online-cloud-storage|Proton Drive~Free tier~Encrypted storage with limited space.~proton.me/drive',
'Find large files~Review large videos and old backups. Confirm a second copy before deleting synced files.',[['Review your Google storage','Check what is using space before buying more.','one.google.com/storage/management']]);
more('learn','Courses & exam prep','graduation-cap','udemy|coursera|skillshare|unacademy|byjus|physics wallah|khan academy|brilliant|testbook|rrb|ntpc|exam prep|competitive exams|learn online|online courses|edx|nptel|duolingo|classes',
'SWAYAM~Free study~Indian courses with optional paid certificate exams.~swayam.gov.in|NPTEL~Free lectures~Engineering lectures including ECE. Certification may cost extra.~nptel.ac.in|Khan Academy~Free~Practise arithmetic and algebra.~www.khanacademy.org|freeCodeCamp~Free~Work through programming exercises and projects.~www.freecodecamp.org',
'Practise under time pressure~Take a timed test first. Revise the two topics where you lost the most marks.',[['SWAYAM enrolment','View open courses and check exam fees and dates.','swayam.gov.in']]);
more('note','Notes & tasks','notebook-pen','notion|evernote|todoist|obsidian|trello|asana|clickup|note taking|to do list|task manager|project management|take notes|monday.com',
'Joplin~Open source~Local notes with optional sync.~joplinapp.org|Google Keep~Free~Lists and reminders with a Google account.~keep.google.com|Notion~Free tier~Personal pages with collaboration limits.~www.notion.com/pricing',
'Test portability~Export a notebook including attachments before moving everything.',[['Notion for education','Check eligibility with a higher education account.','www.notion.com/product/notion-for-education']]);
more('web','Websites & hosting','globe','wordpress|wix|squarespace|shopify|hostinger|framer|webflow|netlify|vercel|website builder|website hosting|web hosting|build a website|cloud hosting|aws|google cloud|digitalocean|azure|firebase|render.com',
'GitHub Pages~Free tier~Host a static portfolio from a public repository. Check usage rules.~pages.github.com|Cloudflare Pages~Free tier~Publish static sites. Builds and functions have quotas.~pages.cloudflare.com|Google Sites~Free tier~Basic websites with a Google account.~sites.google.com',
'Try the included address~Test your site on its free subdomain before paying for a custom address.',[['AWS Free Tier','Check new-user credit limits, expiry and plan type.','aws.amazon.com/free/']]);
more('audio','Music creation','audio-lines','suno|udio|bandlab|fl studio|ableton|audacity|logic pro|ai music|music generator|song generator|beat maker|audio editor|vocal remover|adobe audition|audio editing|music production|soundraw|sound effects',
'BandLab~Free tier~Arrange tracks in a mobile or web studio.~www.bandlab.com|Audacity~Open source~Record and mix audio on a computer.~www.audacityteam.org|Suno~Limited free~Generate drafts. Check your rights before publishing.~suno.com/pricing',
'Track licences~Keep a note of the licence for each sound used in a monetised project.');
more('3d','3D & animation','box','blender|cinema 4d|maya|3ds max|unity|unreal engine|godot|3d modelling|3d modeling|3d animation|vfx|game engine|game creation|animator|animation software',
'Blender~Open source~Model, animate and render on desktop.~www.blender.org|Godot~Open source~Build 2D and 3D games for Android and desktop.~godotengine.org|OpenToonz~Open source~Draw 2D scenes and animate them on desktop.~opentoonz.github.io/e/',
'Render a sample~Start with a few low resolution frames. Check lighting and motion before a long render.',[],['Blender community','discord.com/servers/185590609631903755']);
more('ui','UI design','layout-template','figma|adobe xd|sketch.com|figjam|miro|ux design|wireframe|prototype|whiteboard|mockups|diagram maker|lucidchart|draw.io',
'Penpot~Open source~Design and prototype in a browser.~penpot.app|Excalidraw~Free web~Sketch wireframes and diagrams.~excalidraw.com|diagrams.net~Free web~Build flowcharts and network diagrams.~app.diagrams.net',
'Test one task~Complete a full path on a narrow phone before designing the rest.',[['Figma education','Check education eligibility for additional tools.','www.figma.com/education/']]);
more('writing','Writing & grammar','pen-tool','grammarly|quillbot|wordtune|prowritingaid|languagetool|grammar checker|check grammar|paraphrase|paraphrasing|writing assistant|jasper.ai|copy.ai|spell checker|essay writer',
'LanguageTool~Free tier~Spelling and grammar checks with limits.~languagetool.org|Hemingway Editor~Free web~Find difficult sentences and check readability.~hemingwayapp.com|LibreOffice Writer~Open source~Spell-check offline on desktop.~www.libreoffice.org',
'Keep your meaning~Check names, numbers and technical terms after accepting corrections.');
more('calls','Messaging & video calls','messages-square','zoom|google meet|microsoft teams|slack|discord|skype|whatsapp|telegram|signal messenger|messaging app|video calls|video conferencing|online meetings',
'Jitsi Meet~Free web~Meet in a browser. Hosts may need to sign in.~meet.jit.si|Google Meet~Free tier~Google account required. Time limits apply.~meet.google.com|Signal~Free app~Messages and calls using a phone number.~signal.org',
'Fix a choppy call~Test audio first with the camera off, then try a more stable network.');
more('privacy','Passwords & privacy','shield-check','lastpass|dashlane|1password|bitwarden|password manager|vpn|protonvpn|expressvpn|nordvpn|surfshark|antivirus|malwarebytes|privacy app',
'Bitwarden~Free tier~Store and sync personal passwords.~bitwarden.com/products/personal/|Proton VPN~Free tier~VPN with a limited server selection.~protonvpn.com/free-vpn|Play Protect~Built in~Scan installed apps in Google Play.~support.google.com/googleplay/answer/2812853',
'Protect your logins~Use different passwords, enable passkeys where supported and store recovery codes securely.');
more('stock','Stock photos & footage','image','pexels|pixabay|envato|shutterstock|istock|adobe stock|unsplash|storyblocks|motion array|stock footage|stock images|stock photos|stock video|royalty free',
'Pexels~Free library~Photos and video clips with licence conditions.~www.pexels.com|Pixabay~Free library~Photos and footage. Review each item’s terms.~pixabay.com|Unsplash~Free selection~Choose free results instead of Plus assets.~unsplash.com',
'Keep a record~Save the source and licence when downloading. Check if people or logos need extra permissions.');
more('subs','Captions & transcription','speech','otter.ai|otter ai|fireflies.ai|whisper|transcription|speech to text|audio to text|subtitles|auto caption|caption generator|transcribe|tactiq|notta|rev.com|subtitle editor',
'Subtitle Edit~Open source~Time and edit subtitles on desktop.~www.nikse.dk/subtitleedit|Whisper~Open source~Local command-line transcription on a computer.~github.com/openai/whisper|YouTube Studio~Free tool~Review auto captions on supported uploads.~studio.youtube.com',
'Check key details~Verify fast speech, names and numbers at half speed. Then try reading with audio off.');
more('jobs','Résumés & careers','briefcase-business','resume maker|resume builder|cv maker|cv builder|create resume|zety|enhancv|resume.io|novoresume|linkedin|naukri|resumebuilder|job portal|job search',
'Reactive Resume~Open source~Build a résumé in a browser.~rxresu.me|Google Docs~Free tier~Create and export a résumé as a PDF.~docs.google.com|National Career Service~Public portal~Job listings and events in India.~www.ncs.gov.in',
'Check reading order~Paste the exported text into a plain text editor. Verify dates, job titles and contact details.');
more('lang','Translation','languages','deepl|google translate|translate text|translator|translate to telugu|translate to english|language translation',
'Google Translate~Free web~Translate text and compare Telugu phrases.~translate.google.com|Bing Translator~Free web~Compare a second translation.~www.bing.com/translator',
'Check local terms~Keep proper names in the original script. Ask a fluent reader to review important translations.');
more('stores','Shopping & memberships','shopping-bag','amazon|amazon.in|amazon prime membership|flipkart|flipkart plus|myntra|ajio|meesho|shopping apps|online shopping|shopping sites|shopping offers|shopping coupons',
'PriceBefore~Free lookup~Paste a supported Indian store URL for price history.~www.pricebefore.com|Buyhatke~Free lookup~Compare a listing or track price changes.~buyhatke.com',
'Match the variant~Compare size, colour, warranty and delivery. Keep trade-in credits separate.',[['Amazon India deals','Confirm all bank and coupon conditions at checkout.','www.amazon.in/deals'],['Flipkart offers','Check store offers and eligibility for your account.','www.flipkart.com/offers-list']]);
