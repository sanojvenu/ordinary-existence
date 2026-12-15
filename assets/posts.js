(function (global) {
  "use strict";

  var REPO_OWNER = "sanojvenu";
  var REPO_NAME = "ordinary-existence";
  var POSTS_PATH = "posts.json";
  var DEFAULT_INDEX_HEADING = "Eight ways of looking at life";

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
          indexHeading: String(data.indexHeading || "").trim() || DEFAULT_INDEX_HEADING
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
    SECTIONS: SECTIONS,
    normalizeSections: normalizeSections,
    escapeHtml: escapeHtml,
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
    renderPhotoBoxHtml: renderPhotoBoxHtml
  };
})(window);
