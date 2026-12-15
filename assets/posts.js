(function (global) {
  "use strict";

  var REPO_OWNER = "sanojvenu";
  var REPO_NAME = "ordinary-existence";
  var POSTS_PATH = "posts.json";
  var DEFAULT_INDEX_HEADING = "Eight ways of looking at life";
  var DEFAULT_THOUGHT_LABEL = "A thought to take with you";
  var DEFAULT_THOUGHTS = [
    "Perhaps growing older is simply learning that the world owes us nothing, and yet we owe ourselves a little kindness.",
    "Some days are only a window and a cup of tea. That, too, is a life.",
    "We are all somebody else’s ordinary character."
  ];
  var DEFAULT_CONTACT = {
    heading: "Life is happening. We might as well write some of it down.",
    body: "Come back whenever you have a little time to think. If something here stayed with you, I would be glad to hear it.",
    authorLabel: "Written by",
    author: "Athira",
    emailLabel: "Write to me",
    email: "st.elephantstories@gmail.com"
  };
  var DEFAULT_HERO = {
    headline: "A journal of people, passing thoughts, ordinary days and the *extraordinary things hidden inside them.*",
    subtitle: "Notes on being human, making sense of life, and occasionally making a mess of both.",
    ctaText: "Read the latest story",
    image: "",
    caption: "Morning light, an ordinary Tuesday."
  };

  var SECTIONS = [
    {
      name: "The Unsaid",
      quote: "The things that found their way into words.",
      what: "Poems, fragments and unfinished feelings"
    },
    {
      name: "Little Epiphanies",
      quote: "Small stories. Larger meanings.",
      what: "Short stories and small discoveries"
    },
    {
      name: "The Cast of Ordinary Days",
      quote: "A collection of people who make life interesting.",
      what: "Family, friends and strangers"
    },
    {
      name: "Borrowed Words",
      quote: "Some words are written by others, but somehow belong to us.",
      what: "Favourite lines from authors"
    },
    {
      name: "Field Notes",
      quote: "An account of being here.",
      what: "Memories and everyday life"
    },
    {
      name: "The Mind’s Attic",
      quote: "No particular order. No particular point.",
      what: "Unfinished thoughts and reflections"
    },
    {
      name: "The Bigger Picture",
      quote: "Trying to make sense of things that may never make sense.",
      what: "Essays on life and society"
    },
    {
      name: "The Art of Becoming",
      quote: "The lifelong business of becoming a better human.",
      what: "Self-awareness and growth"
    }
  ];

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function slugify(text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "post-" + Date.now();
  }

  function formatDateLabel(isoDate) {
    if (!isoDate) return "";
    var parts = String(isoDate).split("-");
    if (parts.length !== 3) return isoDate;
    var y = Number(parts[0]);
    var m = Number(parts[1]) - 1;
    var d = Number(parts[2]);
    var dt = new Date(Date.UTC(y, m, d));
    if (isNaN(dt.getTime())) return isoDate;
    return dt.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC"
    });
  }

  function estimateReadTime(body) {
    var words = String(body || "").trim().split(/\s+/).filter(Boolean).length;
    var mins = Math.max(1, Math.round(words / 180));
    return mins + " min read";
  }

  function sortPosts(posts) {
    return (posts || []).slice().sort(function (a, b) {
      return String(b.date || "").localeCompare(String(a.date || ""));
    });
  }

  function normalizeSections(rawSections) {
    if (!Array.isArray(rawSections) || !rawSections.length) {
      return SECTIONS.map(function (s) { return Object.assign({}, s); });
    }
    var cleaned = rawSections
      .filter(function (s) { return s && String(s.name || "").trim(); })
      .map(function (s) {
        return {
          name: String(s.name).trim(),
          quote: String(s.quote || "").trim(),
          what: String(s.what || "").trim()
        };
      });
    return cleaned.length ? cleaned : SECTIONS.map(function (s) { return Object.assign({}, s); });
  }

  function normalizeHero(rawHero) {
    var h = rawHero && typeof rawHero === "object" ? rawHero : {};
    return {
      headline: String(h.headline !== undefined ? h.headline : DEFAULT_HERO.headline).trim() || DEFAULT_HERO.headline,
      subtitle: String(h.subtitle !== undefined ? h.subtitle : DEFAULT_HERO.subtitle).trim(),
      ctaText: String(h.ctaText !== undefined ? h.ctaText : DEFAULT_HERO.ctaText).trim() || DEFAULT_HERO.ctaText,
      image: sanitizeImageSrc(h.image),
      caption: String(h.caption !== undefined ? h.caption : DEFAULT_HERO.caption).trim()
    };
  }

  function normalizeThoughts(rawThoughts) {
    if (!Array.isArray(rawThoughts) || !rawThoughts.length) {
      return DEFAULT_THOUGHTS.slice();
    }
    var cleaned = rawThoughts
      .map(function (t) { return String(t || "").trim(); })
      .filter(Boolean);
    return cleaned.length ? cleaned : DEFAULT_THOUGHTS.slice();
  }

  function normalizeContact(rawContact) {
    var c = rawContact && typeof rawContact === "object" ? rawContact : {};
    return {
      heading: String(c.heading !== undefined ? c.heading : DEFAULT_CONTACT.heading).trim() || DEFAULT_CONTACT.heading,
      body: String(c.body !== undefined ? c.body : DEFAULT_CONTACT.body).trim(),
      authorLabel: String(c.authorLabel !== undefined ? c.authorLabel : DEFAULT_CONTACT.authorLabel).trim() || DEFAULT_CONTACT.authorLabel,
      author: String(c.author !== undefined ? c.author : DEFAULT_CONTACT.author).trim() || DEFAULT_CONTACT.author,
      emailLabel: String(c.emailLabel !== undefined ? c.emailLabel : DEFAULT_CONTACT.emailLabel).trim() || DEFAULT_CONTACT.emailLabel,
      email: String(c.email !== undefined ? c.email : DEFAULT_CONTACT.email).trim() || DEFAULT_CONTACT.email
    };
  }

  function loadJournalData() {
    return fetch(POSTS_PATH, { cache: "no-cache" })
      .then(function (res) {
        if (!res.ok) throw new Error("Could not load journal data (" + res.status + ")");
        return res.json();
      })
      .then(function (data) {
        return {
          posts: sortPosts(Array.isArray(data.posts) ? data.posts : []),
          sections: normalizeSections(data.sections),
          indexHeading: String(data.indexHeading || "").trim() || DEFAULT_INDEX_HEADING,
          hero: normalizeHero(data.hero),
          thoughtLabel: String(data.thoughtLabel || "").trim() || DEFAULT_THOUGHT_LABEL,
          thoughts: normalizeThoughts(data.thoughts),
          contact: normalizeContact(data.contact)
        };
      });
  }

  function loadPosts() {
    return loadJournalData().then(function (d) { return d.posts; });
  }

  function renderStoryBody(bodyText) {
    var blocks = String(bodyText || "")
      .replace(/\r\n/g, "\n")
      .trim()
      .split(/\n{2,}/);
    return blocks
      .filter(function (b) { return b.trim().length > 0; })
      .map(function (block) {
        var trimmed = block.trim();
        if (trimmed.indexOf("> ") === 0) {
          var quoteText = trimmed
            .split("\n")
            .map(function (line) { return line.replace(/^>\s?/, ""); })
            .join("\n");
          return "<blockquote>" + escapeHtml(quoteText) + "</blockquote>";
        }
        return "<p>" + escapeHtml(trimmed) + "</p>";
      })
      .join("\n");
  }

  function encodeBase64Utf8(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin);
  }

  function decodeBase64Utf8(base64) {
    var bin = atob(String(base64 || "").replace(/\s/g, ""));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  function arrayBufferToBase64(buffer) {
    var bytes = new Uint8Array(buffer);
    var chunkSize = 0x8000;
    var parts = [];
    for (var i = 0; i < bytes.length; i += chunkSize) {
      parts.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize)));
    }
    return btoa(parts.join(""));
  }

  function sanitizeImageSrc(src) {
    var s = String(src || "").trim();
    if (!s) return "";
    if (/^(https?:\/\/|images\/|\.?\/)/i.test(s) && !/^javascript:/i.test(s)) {
      return s;
    }
    return "";
  }

  var DEFAULT_FEATURE_SVG =
    '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
    '<rect width="400" height="300" fill="#8E8E8E"/>' +
    '<rect x="110" y="40" width="130" height="190" fill="#161616"/>' +
    '<rect x="118" y="48" width="55" height="174" fill="#4C4C4C"/><rect x="177" y="48" width="55" height="174" fill="#4C4C4C"/>' +
    '<g stroke="#2A2A2A" stroke-width="2"><path d="M118 70h55M118 90h55M118 110h55M118 130h55M118 150h55M118 170h55M118 190h55M118 210h55M177 70h55M177 90h55M177 110h55M177 130h55M177 150h55M177 170h55M177 190h55M177 210h55"/></g>' +
    '<path d="M0 212Q170 232 400 196" stroke="#DDD" stroke-width="1.5" fill="none"/>' +
    '<path d="M130 222l34-4 3 42-37 4zM178 218l31-4 4 36-34 5z" fill="#F0F0F0"/>' +
    '<polygon points="290,0 400,0 400,300 210,300" fill="#fff" opacity=".08"/>' +
    '<rect width="400" height="300" filter="url(#grain)" opacity=".3" style="mix-blend-mode:multiply"/>' +
    '</svg>';

  function renderInlineEm(text) {
    return escapeHtml(text).replace(/\*([^*]+)\*/g, "<em>$1</em>");
  }

  var DEFAULT_HERO_SVG =
    '<svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
    '<rect width="400" height="500" fill="url(#sky)"/>' +
    '<polygon points="20,190 150,160 370,430 200,470" fill="url(#beam)" opacity=".6"/>' +
    '<polygon points="150,140 250,120 400,330 290,370" fill="url(#beam)" opacity=".45"/>' +
    '<rect x="220" y="60" width="160" height="230" fill="#1A1A1A"/>' +
    '<rect x="230" y="70" width="68" height="104" fill="#EDEDED"/><rect x="304" y="70" width="68" height="104" fill="#DADADA"/>' +
    '<rect x="230" y="180" width="68" height="100" fill="#D2D2D2"/><rect x="304" y="180" width="68" height="100" fill="#C4C4C4"/>' +
    '<path d="M205 50c34 34 16 130 44 214-26 5-60 6-94 0 18-68 34-146 50-214z" fill="#fff" opacity=".35"/>' +
    '<rect y="392" width="400" height="22" fill="#4A4A4A"/><rect y="414" width="400" height="86" fill="#1C1C1C"/>' +
    '<g stroke="#333" stroke-width="2" fill="none"><path d="M300 392c-6-34-12-58-28-84M305 392c4-34 18-60 34-80M302 392c0-42 3-70-3-100"/></g>' +
    '<g fill="#F2F2F2"><circle cx="272" cy="308" r="5"/><circle cx="339" cy="312" r="5"/><circle cx="299" cy="292" r="5"/><circle cx="286" cy="330" r="4"/><circle cx="322" cy="334" r="4"/></g>' +
    '<path d="M276 372h46l-5 20h-36z" fill="#fff" opacity=".35"/>' +
    '<path d="M130 366h54v28a8 8 0 0 1-8 8h-38a8 8 0 0 1-8-8z" fill="#E8E8E8"/>' +
    '<rect x="56" y="394" width="92" height="7" fill="#9A9A9A"/><rect x="62" y="386" width="80" height="8" fill="#6A6A6A"/>' +
    '<rect width="400" height="500" filter="url(#grain)" opacity=".28" style="mix-blend-mode:multiply"/>' +
    '</svg>';

  function renderHeroPhotoHtml(hero) {
    var imgSrc = sanitizeImageSrc(hero && hero.image);
    if (imgSrc) {
      var altText = (hero && hero.caption) || "Journal homepage photograph";
      return '<div class="photo has-img"><img src="' + escapeHtml(imgSrc) + '" alt="' + escapeHtml(altText) + '"></div>';
    }
    return '<div class="photo" role="img" aria-label="Black-and-white photograph placeholder: light falling through a window onto a table with a cup and flowers">' + DEFAULT_HERO_SVG + '</div>';
  }

  function renderPhotoBoxHtml(post, allowPlaceholder) {
    var imgSrc = sanitizeImageSrc(post && post.image);
    if (imgSrc) {
      var altText = (post.caption || post.title || "Story photograph");
      return '<div class="photo has-img"><img src="' + escapeHtml(imgSrc) + '" alt="' + escapeHtml(altText) + '" loading="lazy"></div>';
    }
    if (allowPlaceholder) {
      return '<div class="photo" role="img" aria-label="Black-and-white photograph placeholder: a shuttered window with washing on a line">' + DEFAULT_FEATURE_SVG + '</div>';
    }
    return "";
  }

  global.OrdinaryPosts = {
    REPO_OWNER: REPO_OWNER,
    REPO_NAME: REPO_NAME,
    POSTS_PATH: POSTS_PATH,
    DEFAULT_INDEX_HEADING: DEFAULT_INDEX_HEADING,
    DEFAULT_THOUGHT_LABEL: DEFAULT_THOUGHT_LABEL,
    DEFAULT_THOUGHTS: DEFAULT_THOUGHTS,
    DEFAULT_CONTACT: DEFAULT_CONTACT,
    DEFAULT_HERO: DEFAULT_HERO,
    SECTIONS: SECTIONS,
    normalizeSections: normalizeSections,
    normalizeHero: normalizeHero,
    normalizeThoughts: normalizeThoughts,
    normalizeContact: normalizeContact,
    escapeHtml: escapeHtml,
    renderInlineEm: renderInlineEm,
    slugify: slugify,
    formatDateLabel: formatDateLabel,
    estimateReadTime: estimateReadTime,
    sortPosts: sortPosts,
    loadJournalData: loadJournalData,
    loadPosts: loadPosts,
    renderStoryBody: renderStoryBody,
    encodeBase64Utf8: encodeBase64Utf8,
    decodeBase64Utf8: decodeBase64Utf8,
    arrayBufferToBase64: arrayBufferToBase64,
    sanitizeImageSrc: sanitizeImageSrc,
    renderHeroPhotoHtml: renderHeroPhotoHtml,
    renderPhotoBoxHtml: renderPhotoBoxHtml
  };
})(window);
