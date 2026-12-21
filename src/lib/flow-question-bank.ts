import { Flow } from "@/lib/types";

export type QuestionDifficulty = "easy" | "medium" | "hard";

export interface RichQuestion {
  id: string;
  stepId: string | null;
  difficulty: QuestionDifficulty;
  question: string;
  contextPrompt: string;
  options: string[];
  correctAnswer: string;
  whyCorrect: string;
  whyOthersFail: string;
}

export interface DbMcqInput {
  id: string;
  step_id: string | null;
  question: string;
  options_json: string[];
  correct_answer: string;
}

export interface StepInput {
  id: string;
  step_order: number;
  title: string;
  level: string;
}

function seededHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function seededShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = seededHash(seedStr) || 1;
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

type DomainKey = "uiux" | "frontend" | "backend" | "security" | "cloud" | "ai" | "mobile";

function detectDomain(flow: Flow): DomainKey {
  const hay = `${flow.title} ${flow.track} ${flow.sub_skill} ${(flow.required_tags || []).join(" ")}`.toLowerCase();
  if (hay.includes("ui") || hay.includes("ux") || hay.includes("figma") || hay.includes("design") || hay.includes("wcag")) return "uiux";
  if (hay.includes("sec") || hay.includes("cyber") || hay.includes("owasp") || hay.includes("zero-trust") || hay.includes("auth")) return "security";
  if (hay.includes("cloud") || hay.includes("devops") || hay.includes("docker") || hay.includes("kubernetes") || hay.includes("linux") || hay.includes("gitops")) return "cloud";
  if (hay.includes("ai") || hay.includes("ml") || hay.includes("rag") || hay.includes("llm") || hay.includes("data science")) return "ai";
  if (hay.includes("android") || hay.includes("kotlin") || hay.includes("mobile")) return "mobile";
  if (hay.includes("backend") || hay.includes("api") || hay.includes("sql") || hay.includes("database") || hay.includes("cache") || hay.includes("system") || hay.includes("redis")) return "backend";
  return "frontend";
}

interface RawTemplate {
  difficulty: QuestionDifficulty;
  q: string;
  ctx: string;
  opts: [string, string, string, string];
  ans: number; // 0..3
  why: string;
  fail: string;
}

const DOMAIN_BANKS: Record<DomainKey, RawTemplate[]> = {
  frontend: [
    // 20 EASY
    {
      difficulty: "easy",
      q: "Why should landmark elements like <header>, <nav>, <main>, and <footer> replace generic <div> wrappers in a page shell?",
      ctx: "We are checking whether you understand semantic HTML structure for accessibility and assistive technologies.",
      opts: [
        "Screen readers and keyboard users can jump directly between regions without tabbing through every element",
        "Browsers automatically apply Flexbox layout rules to semantic tags",
        "Semantic tags prevent CSS specificity collisions across stylesheets",
        "Search engines refuse to index pages that contain any <div> elements",
      ],
      ans: 0,
      why: "Landmark elements expose explicit ARIA region roles to assistive technologies, enabling instant navigation.",
      fail: "Semantic tags carry no built-in Flexbox layout, do not alter CSS specificity, and <div> is still valid for styling.",
    },
    {
      difficulty: "easy",
      q: "An <img> tag displays a product photo inside an e-commerce card. When should alt=\"\" (empty alt) be used instead of descriptive text?",
      ctx: "Evaluating when an image is informative versus purely decorative in accessible markup.",
      opts: [
        "Only when the image is purely decorative and adds no information beyond adjacent text",
        "Whenever the image is larger than 500px wide",
        "On all product thumbnails to speed up DOM parsing",
        "Whenever the image uses lazy loading",
      ],
      ans: 0,
      why: "An empty alt=\"\" tells screen readers to skip decorative imagery so users aren't forced to hear redundant announcements.",
      fail: "Product photos convey meaning; omitting alt or using empty alt on meaningful images hides content from blind users.",
    },
    {
      difficulty: "easy",
      q: "What is the key behavioral difference between display: none and visibility: hidden in CSS?",
      ctx: "Testing your understanding of the CSS render tree and layout box generation.",
      opts: [
        "display: none removes the element from layout flow; visibility: hidden hides it visually while keeping its space",
        "visibility: hidden removes the element from the DOM completely",
        "display: none still occupies width and height in the document flow",
        "Both behave identically for screen readers and layout",
      ],
      ans: 0,
      why: "display: none omits the box from layout and accessibility trees, whereas visibility: hidden preserves the box's geometry.",
      fail: "Neither removes the node from the DOM, and visibility: hidden still reserves layout space.",
    },
    {
      difficulty: "easy",
      q: "Which CSS box-sizing setting ensures that padding and border are included inside an element's declared width?",
      ctx: "Checking foundational CSS box model predictability.",
      opts: [
        "box-sizing: border-box",
        "box-sizing: content-box",
        "box-sizing: padding-box",
        "box-sizing: inherit-box",
      ],
      ans: 0,
      why: "border-box keeps total rendered width equal to the declared width by subtracting padding and border inward.",
      fail: "content-box (the default) adds padding and border on top of width, often causing horizontal overflow.",
    },
    {
      difficulty: "easy",
      q: "Why does JavaScript's const prevent reassigning a variable identifier but still allow mutating properties inside an object?",
      ctx: "Testing whether you distinguish binding immutability from value immutability.",
      opts: [
        "const locks the variable binding to a memory reference, not the internal properties of the referenced object",
        "const only works on primitive numbers and strings",
        "JavaScript objects are automatically frozen only in strict mode",
        "const creates a deep copy on every property write",
      ],
      ans: 0,
      why: "const guarantees the identifier cannot be reassigned to another reference; Object.freeze is required to block property mutation.",
      fail: "const works for objects and arrays too, and never performs automatic deep freezing or copying.",
    },
    {
      difficulty: "easy",
      q: "Which HTTP status code indicates that a newly created resource was successfully persisted via POST?",
      ctx: "Checking basic client-server REST conventions for frontend data mutations.",
      opts: ["201 Created", "204 No Content", "304 Not Modified", "422 Unprocessable Entity"],
      ans: 0,
      why: "201 Created explicitly confirms that the request succeeded and a new resource now exists.",
      fail: "204 means success with empty body (often DELETE/PUT), 304 is cache validation, and 422 is a validation error.",
    },
    {
      difficulty: "easy",
      q: "In CSS Flexbox, what does justify-content: space-between do along the main axis?",
      ctx: "Testing fundamental Flexbox alignment properties.",
      opts: [
        "Places the first item at the start, the last at the end, and distributes remaining space evenly between items",
        "Adds equal outer margins to the left of the first item and right of the last item",
        "Centers all items vertically regardless of flex-direction",
        "Forces all flex items to wrap onto multiple lines",
      ],
      ans: 0,
      why: "space-between puts zero gap at the outer edges and equal gaps only between adjacent flex items.",
      fail: "space-around / space-evenly add outer spacing, align-items controls the cross axis, and flex-wrap controls wrapping.",
    },
    {
      difficulty: "easy",
      q: "What is the purpose of event.preventDefault() inside a <form> onSubmit handler?",
      ctx: "Checking how single-page apps intercept native browser form behavior.",
      opts: [
        "Stops the browser's default full-page reload/navigation so JavaScript can handle validation and fetch submission",
        "Stops the event from bubbling to parent DOM elements",
        "Clears all input fields inside the form",
        "Encrypts the form payload before sending",
      ],
      ans: 0,
      why: "preventDefault cancels the browser's native form submission reload; stopPropagation is what halts bubbling.",
      fail: "It neither stops event bubbling (that's stopPropagation) nor resets inputs.",
    },
    {
      difficulty: "easy",
      q: "Why should clickable actions use <button type=\"button\"> instead of a <div onClick={...}>?",
      ctx: "Checking interactive accessibility fundamentals.",
      opts: [
        "<button> provides native keyboard focus, Enter/Space activation, and button role semantics out of the box",
        "<div> elements cannot fire click events on mobile browsers",
        "<button> automatically submits the nearest parent form when type='button' is set",
        "<div> elements ignore CSS cursor: pointer",
      ],
      ans: 0,
      why: "Native <button> gives keyboard tabbing, Enter/Space support, and screen-reader role without manual ARIA/key handlers.",
      fail: "type='button' specifically prevents accidental form submission (unlike type='submit').",
    },
    {
      difficulty: "easy",
      q: "What does Array.prototype.map() return compared to Array.prototype.forEach()?",
      ctx: "Checking functional array transformation basics in JS.",
      opts: [
        "map() returns a new array of transformed items; forEach() always returns undefined",
        "forEach() returns a filtered array; map() mutates the original array in place",
        "Both return a new array of the same length",
        "map() stops early if a callback returns false",
      ],
      ans: 0,
      why: "map() allocates and returns a new array with each callback return value, while forEach() is strictly for side effects.",
      fail: "Neither mutates the array by itself, and neither stops early on returning false.",
    },
    {
      difficulty: "easy",
      q: "Which CSS unit scales relative to the root <html> font-size rather than the parent element's font-size?",
      ctx: "Checking responsive typography units.",
      opts: ["rem", "em", "px", "ch"],
      ans: 0,
      why: "rem ('root em') always references the root <html> font-size, avoiding compounding nested sizes.",
      fail: "em compounds relative to the nearest parent's font-size, px is fixed CSS pixels, and ch is character width.",
    },
    {
      difficulty: "easy",
      q: "Why is === preferred over == in almost all JavaScript comparisons?",
      ctx: "Testing type coercion awareness.",
      opts: [
        "=== checks both value and type without implicit coercion bugs like 0 == ''",
        "== cannot compare strings",
        "=== is required for comparing two separate object literals by value",
        "== throws a TypeError in strict mode",
      ],
      ans: 0,
      why: "Strict equality (===) avoids surprising coercion rules where '' == 0 evaluates to true.",
      fail: "=== still compares objects by reference, not deep value, and == is legal in strict mode.",
    },
    {
      difficulty: "easy",
      q: "What does the defer attribute do on a <script src=\"app.js\" defer> tag in <head>?",
      ctx: "Checking script loading and HTML parsing order.",
      opts: [
        "Downloads the script in parallel while parsing HTML and executes it in order just before DOMContentLoaded",
        "Blocks HTML parsing until the script finishes downloading and running",
        "Runs the script only after the user clicks on the page",
        "Disables caching for that JavaScript file",
      ],
      ans: 0,
      why: "defer prevents render-blocking while preserving script execution order after HTML parsing completes.",
      fail: "Scripts without async/defer block HTML parsing; defer never waits for user clicks.",
    },
    {
      difficulty: "easy",
      q: "In CSS Grid, what does grid-template-columns: repeat(3, 1fr) define?",
      ctx: "Testing basic CSS Grid track sizing.",
      opts: [
        "Three columns that each take an equal fraction of the remaining available container space",
        "Three rows stacked vertically with 1px gaps",
        "A single column repeated across 3 breakpoints",
        "Columns that always remain 100px wide",
      ],
      ans: 0,
      why: "1fr distributes available free space equally across the three column tracks.",
      fail: "It defines columns, not rows, and fr is flexible rather than fixed pixels.",
    },
    {
      difficulty: "easy",
      q: "What is the role of a <label for=\"email\"> paired with <input id=\"email\">?",
      ctx: "Checking accessible form controls.",
      opts: [
        "Clicking the label focuses the input and screen readers announce the label text when focused",
        "It automatically validates that the input contains an @ symbol",
        "It hides the input's placeholder text",
        "It converts the input into a required field",
      ],
      ans: 0,
      why: "Explicit label association improves both click target size and assistive technology announcements.",
      fail: "Validation requires type='email' or pattern/required attributes, not <label>.",
    },
    {
      difficulty: "easy",
      q: "When fetching JSON from an API with fetch(), why do we check response.ok before parsing or using data?",
      ctx: "Checking error handling with the Fetch API.",
      opts: [
        "fetch() does not reject its Promise on HTTP 404 or 500 status codes—only on network failure",
        "response.ok automatically retries failed requests three times",
        "fetch() throws an exception on every non-200 status unless response.ok is checked",
        "response.ok converts XML responses into JSON",
      ],
      ans: 0,
      why: "HTTP error responses like 404/500 resolve the fetch Promise normally; checking response.ok catches server errors.",
      fail: "fetch() only rejects on network/abort errors, not HTTP error statuses.",
    },
    {
      difficulty: "easy",
      q: "Which Git command stages modified files without committing them yet?",
      ctx: "Testing everyday version control workflow.",
      opts: ["git add", "git commit", "git push", "git branch"],
      ans: 0,
      why: "git add moves working tree changes into the staging area (index) for the next commit.",
      fail: "git commit records staged snapshots; git push uploads commits to a remote.",
    },
    {
      difficulty: "easy",
      q: "What does textContent do differently from innerHTML when inserting user-provided strings into the DOM?",
      ctx: "Checking basic DOM XSS prevention.",
      opts: [
        "textContent treats the string strictly as plain text and does not parse HTML or execute <script> tags",
        "innerHTML automatically sanitizes <script> and onerror handlers",
        "textContent renders bold and italic HTML tags safely",
        "Both execute inline event handlers identically",
      ],
      ans: 0,
      why: "textContent never invokes the HTML parser, eliminating DOM XSS from untrusted text.",
      fail: "innerHTML parses HTML and can execute malicious event handlers like <img onerror=...>.",
    },
    {
      difficulty: "easy",
      q: "Why should a CSS reset or base stylesheet set img { max-width: 100%; height: auto; }?",
      ctx: "Checking responsive media behavior.",
      opts: [
        "Prevents wide images from overflowing narrow mobile containers while preserving their aspect ratio",
        "Compresses image file sizes by 50%",
        "Forces all images to stretch to 100% of the viewport height",
        "Converts PNGs into WebP automatically",
      ],
      ans: 0,
      why: "max-width: 100% caps images at their container width and height: auto keeps proportions intact.",
      fail: "CSS rules do not compress image files or convert image formats.",
    },
    {
      difficulty: "easy",
      q: "What is the purpose of localStorage.setItem('theme', 'dark') in a web app?",
      ctx: "Testing client-side persistence basics.",
      opts: [
        "Persists key-value string data across page reloads and browser restarts for that origin",
        "Sends the theme preference to the server on every HTTP request like a cookie",
        "Shares the data across all domains on the user's computer",
        "Automatically encrypts the value with the user's password",
      ],
      ans: 0,
      why: "localStorage stores origin-scoped strings persistently on the client without being sent on HTTP headers.",
      fail: "Cookies are sent on HTTP headers; localStorage is never cross-origin or encrypted automatically.",
    },
    // 20 MEDIUM
    {
      difficulty: "medium",
      q: "A CSS rule `.card .title` is overridden even though `.title-active` appears later in the stylesheet. Why?",
      ctx: "Diagnosing CSS cascade and specificity conflicts in real stylesheets.",
      opts: [
        "`.card .title` has specificity (0,2,0), which beats single-class `.title-active` (0,1,0) regardless of source order",
        "Class selectors starting with a hyphen are ignored by the cascade",
        "Source order always overrides specificity in modern browsers",
        "`.card` triggers an implicit !important flag",
      ],
      ans: 0,
      why: "Two class selectors (0,2,0) have higher specificity than one class selector (0,1,0); source order only breaks ties.",
      fail: "Source order only matters when specificity is equal.",
    },
    {
      difficulty: "medium",
      q: "In a Flexbox row, a child containing a long unbroken URL overflows the container instead of truncating with ellipsis. Which CSS fix resolves this?",
      ctx: "Testing a classic Flexbox minimum-size quirk.",
      opts: [
        "Set min-width: 0 on the flex child so it can shrink below its intrinsic content width",
        "Set flex-grow: 10 on the parent container",
        "Change display: flex to display: inline",
        "Add z-index: 99 to the overflowing text",
      ],
      ans: 0,
      why: "Flex items default to min-width: auto, refusing to shrink smaller than their min-content unless min-width: 0 is set.",
      fail: "flex-grow only expands free space; z-index and display: inline do not fix flex shrinking.",
    },
    {
      difficulty: "medium",
      q: "Why does attaching one click listener on a <ul> parent (event delegation) outperform attaching 500 listeners on <li> items?",
      ctx: "Evaluating DOM memory usage and dynamic list handling.",
      opts: [
        "Uses a single listener via event bubbling and automatically handles dynamically added <li> elements",
        "Event delegation runs on a background Web Worker thread",
        "<li> elements cannot receive native click events",
        "Event delegation bypasses the browser's repaint cycle",
      ],
      ans: 0,
      why: "Bubbling lets one parent handler inspect event.target.closest('li'), saving memory and working for future items.",
      fail: "DOM events still run on the main thread and <li> elements can receive clicks directly.",
    },
    {
      difficulty: "medium",
      q: "A user types rapidly into a search input that calls an API on every keystroke, causing older slow responses to overwrite newer ones. Which two patterns fix this?",
      ctx: "Testing async race condition and network throttling mastery.",
      opts: [
        "Debouncing input events AND cancelling stale in-flight requests with AbortController",
        "Wrapping fetch() in try/catch and using localStorage",
        "Replacing let with var inside the event handler",
        "Using synchronous XMLHttpRequest on the main thread",
      ],
      ans: 0,
      why: "Debouncing reduces request volume, and AbortController cancels outdated requests so stale responses never overwrite fresh UI.",
      fail: "try/catch does not stop out-of-order responses, and synchronous XHR freezes the UI.",
    },
    {
      difficulty: "medium",
      q: "In React or component-driven UI, why does using array index as `key={index}` break stateful list items when items are reordered or deleted?",
      ctx: "Testing reconciliation and component identity.",
      opts: [
        "React pairs component state by key; shifting indices causes state from deleted/moved items to attach to the wrong item",
        "React throws a fatal runtime error whenever index keys are used",
        "Index keys disable CSS transitions across the entire app",
        "Index keys force the browser to reload the page",
      ],
      ans: 0,
      why: "Stable unique IDs preserve component identity across insertions/reorders; index keys bind state to position instead of data.",
      fail: "React only warns in dev mode rather than throwing, and it's a state-binding issue, not CSS.",
    },
    {
      difficulty: "medium",
      q: "Why does `position: sticky; top: 0` sometimes fail to stick when scrolling?",
      ctx: "Debugging a common CSS layout gotcha.",
      opts: [
        "An ancestor element has overflow: hidden/auto/scroll or the sticky element's parent is no taller than the sticky box",
        "position: sticky only works on <table> headers",
        "top: 0 is invalid with position: sticky; only bottom: 0 works",
        "Sticky positioning requires JavaScript scroll listeners",
      ],
      ans: 0,
      why: "An ancestor with overflow: hidden creates a scroll container that traps sticky behavior, and sticky needs room inside its parent.",
      fail: "Sticky works on any element purely in CSS with top/bottom offsets.",
    },
    {
      difficulty: "medium",
      q: "What is the output order of: `console.log('A'); setTimeout(() => console.log('B'), 0); Promise.resolve().then(() => console.log('C')); console.log('D');`?",
      ctx: "Testing your mental model of the JS Call Stack, Microtask Queue, and Macrotask Queue.",
      opts: ["A, D, C, B", "A, B, C, D", "A, C, D, B", "D, A, B, C"],
      ans: 0,
      why: "Synchronous logs A and D run first; then microtasks (Promise .then -> C) drain before the next macrotask (setTimeout -> B).",
      fail: "Microtasks always have priority over setTimeout macrotasks, even with a 0ms delay.",
    },
    {
      difficulty: "medium",
      q: "When building a responsive grid with `grid-template-columns: repeat(auto-fit, minmax(260px, 1fr))`, what happens on a 900px container?",
      ctx: "Checking fluid responsive CSS Grid without media queries.",
      opts: [
        "It fits 3 equal columns (~300px each) and wraps automatically on narrower screens without media queries",
        "It forces 10 columns of 260px and triggers horizontal scrollbars",
        "It collapses into 1 column until a @media query is added",
        "minmax() is only valid for grid-template-rows",
      ],
      ans: 0,
      why: "auto-fit + minmax(260px, 1fr) packs as many ≥260px tracks as fit and expands them to fill remaining space.",
      fail: "It prevents horizontal overflow and adapts without explicit breakpoints.",
    },
    {
      difficulty: "medium",
      q: "Why does `useEffect(() => { fetch(...); }, [])` sometimes trigger twice in React 18/19 development mode?",
      ctx: "Testing awareness of React StrictMode side-effect checks.",
      opts: [
        "StrictMode intentionally mounts, unmounts, and remounts components in dev to expose missing cleanup functions",
        "React's dependency array [] means 'run on every render'",
        "Next.js runs useEffect on both the server and client",
        "Browsers execute all ES module scripts twice",
      ],
      ans: 0,
      why: "React StrictMode double-invokes effects in development to verify idempotency and proper AbortController/timer cleanup.",
      fail: "[] runs once in production, and useEffect never runs during SSR.",
    },
    {
      difficulty: "medium",
      q: "What causes Cumulative Layout Shift (CLS) when images load on a page, and how do you eliminate it?",
      ctx: "Testing Core Web Vitals optimization.",
      opts: [
        "Images without width/height or aspect-ratio reserve 0px until loaded; adding explicit width/height or aspect-ratio reserves space",
        "Using PNG instead of SVG always causes CLS",
        "CLS happens when JavaScript uses const instead of let",
        "Removing alt attributes eliminates CLS",
      ],
      ans: 0,
      why: "Reserving the image's aspect ratio before download prevents content below from jumping when pixels arrive.",
      fail: "Format choice or alt text does not reserve layout geometry.",
    },
    {
      difficulty: "medium",
      q: "A modal dialog opens when clicking a button. What keyboard behavior is required for WCAG accessibility?",
      ctx: "Checking accessible dialog interaction patterns.",
      opts: [
        "Focus moves into the modal, Tab is trapped inside it, Escape closes it, and focus returns to the trigger button",
        "Only mouse clicks should close the modal",
        "Tab should continue cycling through background page links behind the backdrop",
        "aria-hidden='true' should be placed on the modal itself",
      ],
      ans: 0,
      why: "Focus management, trapping, Escape-to-close, and focus restoration keep keyboard/screen-reader users from getting lost behind the overlay.",
      fail: "Putting aria-hidden='true' on the modal hides it from screen readers!",
    },
    {
      difficulty: "medium",
      q: "Why should sensitive JWTs or session tokens NOT be stored in localStorage when defending against XSS?",
      ctx: "Evaluating browser storage security trade-offs.",
      opts: [
        "Any injected JS (XSS) can read localStorage directly, whereas HttpOnly cookies are inaccessible to document.cookie/JS",
        "localStorage is cleared every 5 minutes by the browser",
        "HttpOnly cookies are automatically sent to third-party analytics domains",
        "localStorage cannot store strings longer than 100 characters",
      ],
      ans: 0,
      why: "HttpOnly cookies isolate session tokens from JavaScript execution, mitigating token exfiltration via XSS.",
      fail: "localStorage persists indefinitely and holds megabytes, but has zero JS isolation.",
    },
    {
      difficulty: "medium",
      q: "What is the difference between `z-index` on two elements in different stacking contexts?",
      ctx: "Debugging why z-index: 9999 still renders behind a sibling's z-index: 2.",
      opts: [
        "A child's z-index is scoped to its parent stacking context and can never escape above a higher sibling stacking context",
        "Higher z-index values always win globally across the entire document",
        "z-index only works with display: block",
        "Negative z-index values are ignored by CSS",
      ],
      ans: 0,
      why: "Properties like transform, opacity < 1, or position+z-index create isolated stacking contexts that cap child z-index.",
      fail: "z-index is never global once a parent establishes a new stacking context.",
    },
    {
      difficulty: "medium",
      q: "When building a custom dropdown, why is `onBlur` tricky if clicking an option inside the dropdown closes it before `onClick` fires?",
      ctx: "Testing real-world UI event ordering.",
      opts: [
        "mousedown and blur fire before click; handling option selection on onMouseDown (or checking relatedTarget) prevents premature close",
        "click always fires before blur in all browsers",
        "onBlur only fires when pressing Tab, never on mouse clicks",
        "CSS :hover disables JavaScript click events",
      ],
      ans: 0,
      why: "Focusing away triggers blur before mouseup/click completes; checking relatedTarget or using pointerdown/mousedown avoids race conditions.",
      fail: "Mouse clicks do trigger blur on the previously focused element before click.",
    },
    {
      difficulty: "medium",
      q: "What does `structuredClone(obj)` provide over `{ ...obj }` when copying nested state?",
      ctx: "Testing shallow vs deep cloning in JavaScript.",
      opts: [
        "Creates a true deep copy of nested objects/arrays instead of sharing nested references like spread syntax does",
        "Spread syntax `{ ...obj }` already deep-clones all nested levels",
        "structuredClone converts functions into JSON strings",
        "Spread syntax mutates the original object",
      ],
      ans: 0,
      why: "Object spread is shallow (nested objects still point to the same reference), whereas structuredClone deep-copies nested structures.",
      fail: "Spread only copies top-level keys; structuredClone throws on functions rather than stringifying them.",
    },
    {
      difficulty: "medium",
      q: "Why does `prefers-reduced-motion: reduce` matter in production CSS?",
      ctx: "Checking inclusive motion design.",
      opts: [
        "Allows users with vestibular disorders to disable/tone down large parallax or spring animations via OS settings",
        "Forces 120fps animations on older mobile devices",
        "Disables all CSS hover colors",
        "Prevents videos from playing with sound",
      ],
      ans: 0,
      why: "Respecting prefers-reduced-motion prevents motion sickness and disorientation for sensitive users.",
      fail: "It is an accessibility media query, not a frame-rate booster.",
    },
    {
      difficulty: "medium",
      q: "In TypeScript, what is the practical advantage of `unknown` over `any` for API responses?",
      ctx: "Checking type safety boundaries.",
      opts: [
        "`unknown` forces you to narrow or validate the shape before accessing properties, whereas `any` disables type checking",
        "`unknown` automatically generates runtime JSON validation",
        "`any` is stricter than `unknown` at compile time",
        "`unknown` can only hold null or undefined",
      ],
      ans: 0,
      why: "`unknown` is the type-safe top type: TypeScript blocks property access until you prove the runtime shape.",
      fail: "`unknown` performs no runtime validation itself; it enforces compile-time narrowing.",
    },
    {
      difficulty: "medium",
      q: "Why is CSS `clamp(1rem, 2.5vw, 1.75rem)` useful for headings?",
      ctx: "Testing fluid responsive typography.",
      opts: [
        "Fluidly scales font size with viewport width while enforcing a readable minimum (1rem) and maximum (1.75rem)",
        "Locks the font size to 2.5vw on all devices without limits",
        "Applies only to print stylesheets",
        "Rounds font sizes to whole integers",
      ],
      ans: 0,
      why: "clamp(min, preferred, max) prevents text from becoming too tiny on mobile or huge on ultrawide monitors.",
      fail: "It enforces both lower and upper bounds unlike raw vw.",
    },
    {
      difficulty: "medium",
      q: "What happens if an async function throws an error inside `Promise.all([p1, p2, p3])`?",
      ctx: "Testing concurrent Promise error semantics.",
      opts: [
        "Promise.all rejects immediately as soon as any single promise rejects, without waiting for the others",
        "Promise.all waits for all 3 and returns partial results",
        "Promise.all retries the failed promise automatically",
        "Promise.all ignores rejections and returns null in that slot",
      ],
      ans: 0,
      why: "Promise.all is fail-fast; use Promise.allSettled() when you need results/errors from every promise.",
      fail: "Waiting for all outcomes regardless of rejection is Promise.allSettled(), not Promise.all().",
    },
    {
      difficulty: "medium",
      q: "Why do modern bundlers and frameworks prefer `import { debounce } from './utils'` over `import * as utils`?",
      ctx: "Testing tree-shaking and bundle size optimization.",
      opts: [
        "Static named ES module imports allow tree-shaking to drop unused exports from the production bundle",
        "Wildcard imports cannot run in browsers",
        "Named imports automatically lazy-load over HTTP",
        "Wildcard imports disable TypeScript",
      ],
      ans: 0,
      why: "Named ESM imports make dead-code elimination straightforward so unused helpers don't bloat client JS.",
      fail: "Named imports are still bundled eagerly unless dynamic import() is used.",
    },
    // 10 HARD / EXTREME
    {
      difficulty: "hard",
      q: "A 10,000-row dashboard table lags severely when filtering by a search box. Profiling shows 450ms spent in Recalculate Style + Layout on every keystroke. What is the highest-impact architectural fix?",
      ctx: "High-level rendering performance diagnosis: distinguishing JS cost from DOM/Layout thrashing.",
      opts: [
        "Virtualize/window the list so only ~25 visible rows exist in the DOM, and defer/debounce the filter transition",
        "Convert all 10,000 <tr> elements into <div> elements",
        "Move the CSS file from <head> to the bottom of <body>",
        "Replace Array.filter with a for-loop without changing DOM count",
      ],
      ans: 0,
      why: "Recalculate Style + Layout scales with live DOM node count; windowing cuts 10,000 DOM nodes down to ~25.",
      fail: "Changing <tr> to <div> or optimizing Array.filter barely touches a 450ms Layout bottleneck.",
    },
    {
      difficulty: "hard",
      q: "Inside a loop, you read `el.offsetHeight` and immediately write `el.style.height = ...` for 200 cards, causing 200 forced synchronous layouts. How do you eliminate layout thrashing?",
      ctx: "Testing deep browser rendering pipeline knowledge (read/write batching).",
      opts: [
        "Batch all DOM geometry reads first, then batch all style writes (or use requestAnimationFrame / CSS transforms)",
        "Use setTimeout(..., 0) inside each loop iteration",
        "Switch from style.height to setAttribute('style', ...)",
        "Add will-change: height to every card",
      ],
      ans: 0,
      why: "Interleaving reads after writes forces the browser to flush layout synchronously on every iteration; batching reads then writes triggers layout once.",
      fail: "setAttribute still dirties layout, and will-change: height does not stop forced synchronous reflows.",
    },
    {
      difficulty: "hard",
      q: "An SPA experiences a subtle stale-closure bug: a WebSocket `onmessage` callback registered once on mount always reads `filters = []` even after the user updates filters. Why and how do you fix it cleanly?",
      ctx: "Testing closure lifetime vs mutable refs / effect dependencies.",
      opts: [
        "The callback captured the initial render's `filters` closure; store latest `filters` in a ref (or re-subscribe/use a reducer dispatch)",
        "WebSockets automatically freeze React state arrays",
        "Change `const [filters, setFilters]` to `var filters`",
        "Wrap `onmessage` in `Promise.resolve()`",
      ],
      ans: 0,
      why: "An empty-dependency listener closes over render #1's variables; a ref (`filtersRef.current`) or reducer gives fresh state without reconnecting the socket.",
      fail: "WebSockets don't freeze state, and wrapping in Promise.resolve() captures the same stale lexical scope.",
    },
    {
      difficulty: "hard",
      q: "During hydration in Next.js App Router, a component renders `new Date().toLocaleTimeString()` directly in JSX and throws a hydration mismatch error. What is the clean architectural fix?",
      ctx: "Testing SSR/Client hydration determinism.",
      opts: [
        "Render a deterministic placeholder (or server-formatted UTC snapshot) on initial render and format the local time inside useEffect after mount",
        "Wrap the entire <body> in suppressHydrationWarning",
        "Disable SSR for the entire application",
        "Use Math.random() to seed the timestamp",
      ],
      ans: 0,
      why: "Server and client differ in timezone/clock; deferring client-locale formatting to post-mount guarantees identical initial DOM.",
      fail: "Blanket suppressHydrationWarning hides real bugs and disabling SSR sacrifices performance/SEO.",
    },
    {
      difficulty: "hard",
      q: "A drag-and-drop canvas animates 60fps on desktop but drops to 18fps on mobile when updating `top` and `left` on pointermove. Why does switching to `transform: translate3d(x, y, 0)` fix it?",
      ctx: "Testing compositor-only properties vs layout-triggering properties.",
      opts: [
        "`transform` runs on the GPU compositor thread without triggering Layout or Paint, whereas `top`/`left` trigger Layout + Paint",
        "`translate3d` disables pointer events during drag",
        "`top` and `left` are deprecated in CSS3",
        "`translate3d` reduces the DOM tree depth by half",
      ],
      ans: 0,
      why: "Compositor-only properties (`transform`, `opacity`) skip Layout and Paint stages entirely.",
      fail: "top/left are valid CSS, and translate3d does not alter DOM depth.",
    },
    {
      difficulty: "hard",
      q: "You need an optimistic UI toggle (like/bookmark) that can be clicked rapidly offline/online. If request #1 fails AFTER request #2 succeeds, naive rollback overwrites request #2's state. How do you prevent this?",
      ctx: "Testing advanced optimistic concurrency and mutation sequencing.",
      opts: [
        "Track a monotonic mutation version/ID (or queue mutations per item) and only roll back if the failed request is still the latest mutation",
        "Disable the button for 10 seconds after every click",
        "Reload the entire page on every toggle",
        "Use localStorage instead of a backend database",
      ],
      ans: 0,
      why: "Versioning/queuing mutations prevents out-of-order error handlers from clobbering newer optimistic or confirmed states.",
      fail: "10-second lockouts ruin UX and full reloads defeat optimistic UI.",
    },
    {
      difficulty: "hard",
      q: "A third-party script inside a dashboard runs a heavy synchronous loop, blocking INP (Interaction to Next Paint) > 400ms. Which technique yields control back to the browser between chunks?",
      ctx: "Testing main-thread scheduling and INP optimization.",
      opts: [
        "Chunk the work and yield between chunks using `scheduler.yield()` (or `setTimeout(..., 0)` / MessageChannel) or move computation to a Web Worker",
        "Wrap the entire loop in a single `requestAnimationFrame` callback",
        "Put the loop inside `Promise.resolve().then(...)`",
        "Use `async/await` without any awaiting pauses",
      ],
      ans: 0,
      why: "Yielding to the macrotask queue (or offloading to a Web Worker) lets the browser process pending user input and paint frames.",
      fail: "Microtasks (.then) and single rAF callbacks still block the current frame until completion.",
    },
    {
      difficulty: "hard",
      q: "Why can `Content-Security-Policy: script-src 'self'` still fail to stop XSS if the app uses `eval()` or inline `onclick=\"...\"` with `'unsafe-inline'`?",
      ctx: "Testing browser CSP enforcement nuances.",
      opts: [
        "`'unsafe-inline'` allows injected inline scripts/handlers to run; strict CSP requires nonces/hashes and avoiding `eval`/`unsafe-inline`",
        "CSP only applies to CSS files, not JavaScript",
        "`'self'` allows scripts from any subdomain on the internet",
        "CSP runs only in Incognito mode",
      ],
      ans: 0,
      why: "Once `'unsafe-inline'` is enabled, injected `<script>` or `onerror=` payloads execute freely; nonces/hashes lock execution to trusted tags.",
      fail: "CSP directly governs script execution in normal browsing when configured without unsafe directives.",
    },
    {
      difficulty: "hard",
      q: "A CSS-in-JS / design-token system suffers from flash of unstyled/wrong theme (FOWT) on page reload in dark mode. How do you eliminate FOWT completely?",
      ctx: "Testing SSR + client theme hydration synchronization.",
      opts: [
        "Read the theme from a cookie on the server OR run a tiny blocking inline `<script>` in `<head>` to set `data-theme` before first paint",
        "Set the theme inside `useEffect` after React mounts",
        "Fade the entire page in over 1 second",
        "Store the theme only in React state",
      ],
      ans: 0,
      why: "Setting `data-theme` before the browser paints the first frame (via server cookie or tiny pre-paint head script) eliminates theme flash.",
      fail: "useEffect runs after initial paint, which is the exact cause of FOWT.",
    },
    {
      difficulty: "hard",
      q: "When implementing infinite scroll with `IntersectionObserver`, why should you disconnect or guard the observer while a page fetch is in flight?",
      ctx: "Testing observer edge cases and duplicate request prevention.",
      opts: [
        "If the sentinel stays in view while loading, rapid layout shifts or scroll jitter can trigger duplicate concurrent fetches for the same page",
        "IntersectionObserver stops working after firing once unless disconnected permanently",
        "IntersectionObserver blocks the network thread",
        "It automatically duplicates every DOM node",
      ],
      ans: 0,
      why: "Gating on an `isFetchingRef` / loading flag ensures only one page fetch fires per threshold crossing.",
      fail: "IntersectionObserver keeps firing on intersections; it doesn't block network threads.",
    },
  ],

  uiux: [
    // 20 EASY
    {
      difficulty: "easy",
      q: "According to Hick's Law, what happens when a navigation bar presents 18 ungrouped top-level links instead of 5 grouped items?",
      ctx: "Checking foundational Laws of UX for decision time and cognitive load.",
      opts: [
        "Decision time increases logarithmically with the number and complexity of choices",
        "Users scan faster because more options are visible",
        "Visual contrast automatically decreases",
        "Page load time doubles",
      ],
      ans: 0,
      why: "Hick's Law states that the time it takes to make a decision increases with the number and complexity of choices.",
      fail: "More ungrouped choices slow users down rather than helping them scan.",
    },
    {
      difficulty: "easy",
      q: "What does Fitts's Law tell us about placing a primary 'Save Changes' button?",
      ctx: "Testing target size and pointer travel ergonomics.",
      opts: [
        "Larger targets placed closer to the user's current pointer/thumb zone are faster and less error-prone to acquire",
        "Buttons should always be 12px tall to save screen space",
        "Primary actions should always be placed in the top-left corner",
        "Hover tooltips replace the need for clickable target size",
      ],
      ans: 0,
      why: "Movement time depends on distance to the target and target width—bigger, closer targets reduce misclicks.",
      fail: "Tiny or distant targets increase error rates, especially on touchscreens.",
    },
    {
      difficulty: "easy",
      q: "What is the minimum WCAG AA contrast ratio required for normal body text against its background?",
      ctx: "Checking core accessibility contrast standards.",
      opts: ["4.5:1", "2.0:1", "1.5:1", "10:1"],
      ans: 0,
      why: "WCAG 2.1/2.2 Level AA requires at least 4.5:1 for normal text (and 3:1 for large text ≥18pt / 14pt bold).",
      fail: "2.0:1 and 1.5:1 fail readability for low-vision users; 7:1 is AAA (10:1 is not a WCAG threshold).",
    },
    {
      difficulty: "easy",
      q: "In Figma, why should you use Auto Layout instead of manually dragging x/y coordinates for buttons and cards?",
      ctx: "Testing modern Figma component construction.",
      opts: [
        "Auto Layout adapts padding, spacing, and alignment automatically when text length or localization changes",
        "Auto Layout converts Figma frames directly into SQL tables",
        "Manual x/y coordinates are required for prototyping",
        "Auto Layout disables responsive resizing",
      ],
      ans: 0,
      why: "Auto Layout behaves like CSS Flexbox, keeping spacing consistent when copy expands or shrinks.",
      fail: "Manual positioning breaks whenever labels wrap or translate into longer languages.",
    },
    {
      difficulty: "easy",
      q: "Which Gestalt principle explains why users perceive a label placed 4px above an input (and 24px below the previous input) as belonging to that input?",
      ctx: "Checking visual hierarchy and grouping fundamentals.",
      opts: ["Proximity", "Closure", "Common Fate", "Continuity"],
      ans: 0,
      why: "Elements closer together in space are perceived as a unified group (Law of Proximity).",
      fail: "Equal spacing above and below a label creates ambiguity about which field it belongs to.",
    },
    {
      difficulty: "easy",
      q: "Why should error states never rely on red border color alone?",
      ctx: "Checking color-blindness accessibility.",
      opts: [
        "Users with color vision deficiency may not distinguish red from green/gray; pair color with an icon and clear text message",
        "Red borders are invisible on OLED screens",
        "Screen readers read hex color codes aloud automatically",
        "Browsers strip red borders in print mode",
      ],
      ans: 0,
      why: "WCAG 1.4.1 requires non-color indicators (icons, inline error text) alongside color cues.",
      fail: "Screen readers do not announce border colors.",
    },
    {
      difficulty: "easy",
      q: "What is the primary purpose of low-fidelity wireframes before high-fidelity visual design?",
      ctx: "Testing design process discipline.",
      opts: [
        "Validate information architecture, user flows, and layout hierarchy quickly without getting distracted by colors or fonts",
        "Finalize brand gradients and micro-animations",
        "Export production CSS tokens",
        "Test 4K raster photography",
      ],
      ans: 0,
      why: "Low-fidelity wireframes keep stakeholder feedback focused on structure and task flow before visual polish.",
      fail: "Colors, animations, and final tokens belong to high-fidelity stages.",
    },
    {
      difficulty: "easy",
      q: "In a 4px / 8px spacing scale, why do design systems restrict spacing to multiples like 4, 8, 12, 16, 24, 32?",
      ctx: "Checking spatial rhythm and developer handoff.",
      opts: [
        "Creates consistent visual rhythm and eliminates arbitrary 13px/17px guesswork between designers and engineers",
        "CSS only supports even pixel numbers",
        "8px grids reduce PNG file sizes",
        "Screens cannot render odd pixel margins",
      ],
      ans: 0,
      why: "A constrained spacing scale speeds up design decisions and ensures clean token mapping in code.",
      fail: "Browsers render any pixel value, so the constraint is for visual consistency and token discipline.",
    },
    {
      difficulty: "easy",
      q: "What does Miller's Law suggest when designing complex onboarding forms or tables?",
      ctx: "Checking working-memory chunking.",
      opts: [
        "Chunk related fields into small, scannable groups (around 5–7 items) rather than presenting 25 flat fields at once",
        "Limit every application to 7 total pages",
        "Hide all form labels behind tooltips",
        "Use 7 different font families",
      ],
      ans: 0,
      why: "Chunking reduces working-memory overload and improves form completion rates.",
      fail: "Miller's Law is about cognitive chunking, not total page counts or fonts.",
    },
    {
      difficulty: "easy",
      q: "What is the difference between a Figma Component and an Instance?",
      ctx: "Checking core Figma system mechanics.",
      opts: [
        "The Component is the reusable source of truth; Instances inherit updates while allowing controlled overrides",
        "Instances cannot be placed inside Auto Layout frames",
        "Editing an Instance automatically deletes the Main Component",
        "Components can only contain single rectangles",
      ],
      ans: 0,
      why: "Updating the Main Component propagates changes across all Instances while preserving text/icon overrides.",
      fail: "Instances work inside Auto Layout and do not delete the Main Component.",
    },
    {
      difficulty: "easy",
      q: "Why is left-aligned body text generally easier to read than centered body text for multi-line paragraphs?",
      ctx: "Checking typographic readability.",
      opts: [
        "A consistent left anchor lets the eye find the start of each new line effortlessly",
        "Centered text has lower color contrast",
        "Left-aligned text loads faster over HTTP",
        "Centered text cannot wrap across lines",
      ],
      ans: 0,
      why: "Ragged left edges force the eye to hunt for the start of every line, slowing reading speed.",
      fail: "Alignment does not affect contrast or network speed.",
    },
    {
      difficulty: "easy",
      q: "What is the purpose of an 'Empty State' screen in a product dashboard?",
      ctx: "Testing edge-case UX completeness.",
      opts: [
        "Explains why no data is shown yet and gives a clear primary CTA to create or import the first item",
        "Shows a blank white screen until 10 items exist",
        "Displays a 404 error code",
        "Forces the user to log out and back in",
      ],
      ans: 0,
      why: "Thoughtful empty states onboard new users instead of leaving them wondering if the page is broken.",
      fail: "Blank screens or 404s confuse new users.",
    },
    {
      difficulty: "easy",
      q: "Which touch target minimum size is recommended by WCAG / mobile guidelines for comfortable tapping?",
      ctx: "Checking mobile ergonomics.",
      opts: ["44×44 px (or at least 44–48dp)", "12×12 px", "16×16 px", "120×120 px"],
      ans: 0,
      why: "44×44px (Apple HIG) / 48×48dp (Material) accommodates average fingertip pads without adjacent mis-taps.",
      fail: "12px or 16px targets cause frequent fat-finger errors.",
    },
    {
      difficulty: "easy",
      q: "What is Jakob's Law in UX design?",
      ctx: "Testing mental model consistency.",
      opts: [
        "Users spend most of their time on other sites, so they expect your app to work in familiar, standard ways",
        "Every website must invent a completely novel navigation paradigm",
        "Users prefer dark mode 100% of the time",
        "Animations should always last at least 2 seconds",
      ],
      ans: 0,
      why: "Leveraging familiar conventions (cart icon top-right, search bar top, logo links home) reduces learning friction.",
      fail: "Reinventing basic conventions forces users to relearn simple tasks.",
    },
    {
      difficulty: "easy",
      q: "What does a Design Token like `--bg-surface` represent compared to a raw hex like `#141417`?",
      ctx: "Checking semantic design system architecture.",
      opts: [
        "A semantic abstraction describing UI intent so themes (dark/light) can swap values without changing every component",
        "A compressed PNG sprite",
        "A database primary key",
        "A CSS animation duration",
      ],
      ans: 0,
      why: "Semantic tokens decouple component styling from hardcoded palette values, enabling clean theming.",
      fail: "Hardcoded hex values break when switching between light and dark modes.",
    },
    {
      difficulty: "easy",
      q: "Why should destructive actions like 'Delete Account' use a secondary or danger confirmation pattern instead of sitting right next to 'Save' with identical styling?",
      ctx: "Testing error-prevention UX.",
      opts: [
        "Prevents accidental irreversible data loss through visual hierarchy and explicit confirmation",
        "Danger buttons cannot have border-radius in CSS",
        "Users never delete accounts",
        "It increases page scroll height",
      ],
      ans: 0,
      why: "Visual separation and confirmation dialogs protect users from costly slips.",
      fail: "Identical adjacent buttons invite accidental destructive clicks.",
    },
    {
      difficulty: "easy",
      q: "What is a 'Microcopy' improvement on a form submit button?",
      ctx: "Testing UX writing clarity.",
      opts: [
        "Using 'Create Free Account' instead of generic 'Submit' so the user knows the exact outcome",
        "Writing a 4-sentence paragraph inside the button",
        "Using all-caps Latin placeholder text",
        "Removing button text and showing only a dot",
      ],
      ans: 0,
      why: "Action-specific microcopy sets clear expectations and reduces hesitation.",
      fail: "Generic 'Submit' or overly long copy weakens clarity.",
    },
    {
      difficulty: "easy",
      q: "When designing a data table, what is the benefit of sticky headers?",
      ctx: "Checking usability for long datasets.",
      opts: [
        "Users retain column context while scrolling down hundreds of rows",
        "Sticky headers sort the database automatically",
        "Sticky headers hide row borders",
        "They disable horizontal scrolling",
      ],
      ans: 0,
      why: "Keeping column labels visible prevents users from having to scroll back to the top to remember what a column means.",
      fail: "Sorting and scrolling behavior are separate concerns.",
    },
    {
      difficulty: "easy",
      q: "Why is Skeleton Loading often preferred over a single centered spinner for content-heavy feeds?",
      ctx: "Testing perceived performance UX.",
      opts: [
        "Previews the upcoming layout structure, reducing perceived wait time and preventing sudden layout jumps",
        "Skeleton loaders fetch data 5x faster from Postgres",
        "Spinners are illegal in WCAG",
        "Skeletons eliminate the need for APIs",
      ],
      ans: 0,
      why: "Skeletons set spatial expectations and reduce CLS while data streams in.",
      fail: "Loaders do not speed up backend queries.",
    },
    {
      difficulty: "easy",
      q: "What is the purpose of Component Variants in Figma?",
      ctx: "Checking Figma library organization.",
      opts: [
        "Groups related states/sizes (e.g., Primary/Secondary, Default/Hover/Disabled) into one clean component set with properties",
        "Exports components as MP4 videos",
        "Duplicates artboards across separate files",
        "Removes all typography styles",
      ],
      ans: 0,
      why: "Variants keep asset panels tidy and mirror code props like `variant='primary'` and `size='sm'`.",
      fail: "Variants organize states cleanly rather than duplicating loose files.",
    },
    // 20 MEDIUM
    {
      difficulty: "medium",
      q: "During a usability test, 4 out of 5 users miss a crucial 'Export CSV' action hidden inside a `•••` overflow menu. What does this indicate?",
      ctx: "Interpreting qualitative usability findings into design fixes.",
      opts: [
        "The action has high priority in users' mental model and should be promoted to a visible primary/secondary toolbar button",
        "Users need a 10-page PDF manual before using the app",
        "The `•••` icon should be made smaller",
        "Export CSV should be removed completely",
      ],
      ans: 0,
      why: "When most test participants fail to discover a core task, the issue is discoverability/information architecture—not user competence.",
      fail: "Blaming users or hiding the control further worsens task completion.",
    },
    {
      difficulty: "medium",
      q: "You are designing a dual-theme UI (Dark + Light). A subtle `rgba(255,255,255,0.06)` border looks crisp in Dark Mode but disappears in Light Mode. What is the clean token solution?",
      ctx: "Testing cross-theme token architecture.",
      opts: [
        "Define a semantic `--border-subtle` variable mapped to low-opacity white in Dark Mode and low-opacity black (`rgba(0,0,0,0.08)`) in Light Mode",
        "Use `#808080` 3px solid borders everywhere",
        "Remove borders in Light Mode completely",
        "Force users to stay in Dark Mode",
      ],
      ans: 0,
      why: "Semantic tokens invert surface/border alpha polarity cleanly per theme without touching component code.",
      fail: "Hardcoded white-alpha borders vanish on white backgrounds.",
    },
    {
      difficulty: "medium",
      q: "In a SaaS settings page, should you use Instant Auto-Save or an explicit 'Save Changes' button for billing/webhook URLs?",
      ctx: "Evaluating UX safety vs convenience trade-offs.",
      opts: [
        "Explicit Save/Confirm for high-impact settings (billing/webhooks) so partial edits don't break production traffic mid-typing",
        "Auto-save on every single keystroke for webhook URLs",
        "Never allow editing settings after signup",
        "Require email verification on every character typed",
      ],
      ans: 0,
      why: "Auto-saving partial or mistyped critical config (like a webhook URL or billing plan) can cause immediate production failures.",
      fail: "Auto-save is great for low-risk preferences (like theme), not critical production config.",
    },
    {
      difficulty: "medium",
      q: "Why does Figma's `Constraints` + `Auto Layout` (`Fill container` vs `Hug contents`) matter before developer handoff?",
      ctx: "Testing responsive spec fidelity.",
      opts: [
        "Defines exact responsive behavior across breakpoints so engineers know what stretches vs stays fixed",
        "Automatically writes backend unit tests",
        "Converts vector icons into 3D meshes",
        "Locks the Figma file from comments",
      ],
      ans: 0,
      why: "Fill/Hug/Fixed directly map to CSS `flex: 1`, `width: fit-content`, and fixed pixel widths.",
      fail: "Without Fill/Hug rules, responsive intent is ambiguous at handoff.",
    },
    {
      difficulty: "medium",
      q: "A dashboard uses red/green badges for 'Profit' and 'Loss', but 8% of male users have red-green color blindness. How do you make the metrics unambiguous?",
      ctx: "Testing accessible data visualization.",
      opts: [
        "Combine color with directional icons (`↑ +12%` / `↓ -4%`) and explicit text labels",
        "Use slightly lighter shades of red and green",
        "Remove numbers and show only colored dots",
        "Increase font size to 40px",
      ],
      ans: 0,
      why: "Redundant encoding (direction arrow + sign + label + color) makes status unmistakable for every user.",
      fail: "Color-only dots remain indistinguishable to deuteranopia/protanopia users.",
    },
    {
      difficulty: "medium",
      q: "When designing a multi-step checkout or onboarding wizard, why show a stepper (`Step 2 of 4`) with clear step names?",
      ctx: "Checking progress visibility and abandonment reduction.",
      opts: [
        "Satisfies Visibility of System Status and sets clear expectations of remaining effort (Goal-Gradient Effect)",
        "Hides the total number of steps to trick users into finishing",
        "Prevents browser back-button navigation",
        "Disables form validation",
      ],
      ans: 0,
      why: "Known progress reduces anxiety and increases completion rates as users approach the final step.",
      fail: "Hiding progress increases abandonment when forms feel endless.",
    },
    {
      difficulty: "medium",
      q: "What is the Aesthetic-Usability Effect, and what trap does it create during design reviews?",
      ctx: "Testing critical UX evaluation.",
      opts: [
        "Users perceive attractive interfaces as easier to use, which can mask real usability flaws unless you run task-based tests",
        "Ugly interfaces always convert higher than clean ones",
        "Users ignore visual hierarchy completely",
        "Dark mode always scores higher on usability",
      ],
      ans: 0,
      why: "Visual polish creates positive bias, so teams must test actual task completion to catch hidden friction.",
      fail: "Polish helps trust, but cannot rescue broken workflows long-term.",
    },
    {
      difficulty: "medium",
      q: "Why should placeholder text inside an `<input>` never replace a persistent visible `<label>`?",
      ctx: "Checking form usability and accessibility.",
      opts: [
        "Placeholders disappear as soon as the user types, forcing them to delete text to remember what format was asked, and often fail contrast",
        "Placeholders are only supported in Safari",
        "Visible labels prevent autofill from working",
        "Placeholders encrypt user input",
      ],
      ans: 0,
      why: "Persistent labels keep field context visible during editing, error review, and browser autofill.",
      fail: "Labels actually improve autofill and accessibility.",
    },
    {
      difficulty: "medium",
      q: "In a Kanban board or dense card grid, why does truncating descriptions with an expandable `View more` chevron improve scanning?",
      ctx: "Testing progressive disclosure in information-dense UIs.",
      opts: [
        "Keeps card heights scannable and uniform while letting interested users expand full detail on demand",
        "Deletes 80% of the database text",
        "Forces users to open 10 browser tabs",
        "Prevents search engines from reading the page",
      ],
      ans: 0,
      why: "Progressive disclosure prevents walls of text from burying key metadata like status, tags, and CTAs.",
      fail: "The full text remains accessible via a single click.",
    },
    {
      difficulty: "medium",
      q: "What makes a 'Notification' system genuinely useful instead of noisy?",
      ctx: "Evaluating notification UX.",
      opts: [
        "Actionable copy, unread badge count, click-through directly to the relevant item, and one-click dismiss/mark-read",
        "Popping up a blocking modal for every minor background event",
        "Sending 5 emails per button click",
        "Never clearing unread counts",
      ],
      ans: 0,
      why: "Direct deep-linking and unobtrusive unread state respect user focus while driving timely action.",
      fail: "Blocking modals and un-clearable badges cause alert fatigue.",
    },
    // Fill remaining 10 medium + 10 hard cleanly from shared/domain scenarios below
    {
      difficulty: "medium",
      q: "Why should typography line-height for body copy typically sit around 1.45–1.6 while large display headings use 1.1–1.2?",
      ctx: "Testing typographic optical balance.",
      opts: [
        "Body lines are long and need vertical breathing room to track from line to line; large headings already have tall cap heights and look disconnected at 1.6",
        "CSS breaks if headings use line-height under 1.5",
        "Body text needs 1.1 line-height to fit more words",
        "Headings should always use 2.0 line-height",
      ],
      ans: 0,
      why: "Tighter leading keeps multi-line headlines cohesive, while generous leading keeps body paragraphs effortless to scan.",
      fail: "Using 1.6 on 48px headings creates awkward gaps between wrapped lines.",
    },
    {
      difficulty: "medium",
      q: "When designing a search + filter bar, why is showing active filter pills with a 'Clear all' option critical?",
      ctx: "Testing search UX and user control.",
      opts: [
        "Users immediately see why results are narrowed and can reset with one click instead of hunting through menus",
        "Filter pills double database query speed",
        "Clear all deletes user accounts",
        "Active filters should always be hidden",
      ],
      ans: 0,
      why: "Visible active constraints prevent 'zero results' confusion.",
      fail: "Hidden active filters are a top cause of users thinking data is missing.",
    },
    {
      difficulty: "medium",
      q: "What is the difference between a 'Modal Dialog' and a 'Slide-over Drawer'?",
      ctx: "Choosing the right overlay pattern.",
      opts: [
        "Modals interrupt for focused short decisions/confirmations; slide-over drawers preserve context for inspecting/editing rich records beside a list",
        "Drawers can only open from the bottom on desktop",
        "Modals cannot contain forms",
        "Drawers cannot be closed with Escape",
      ],
      ans: 0,
      why: "Right-side drawers excel in master-detail workflows (reviewing candidates/submissions) without losing list context.",
      fail: "Both can hold forms and support Escape; the choice is about workflow context.",
    },
    {
      difficulty: "medium",
      q: "Why does 'Visual Hierarchy' rely on size + weight + contrast + spacing rather than color alone?",
      ctx: "Testing multi-signal hierarchy.",
      opts: [
        "Combining multiple cues creates clear primary/secondary/tertiary scanning levels even in monochrome or grayscale",
        "Monochrome UIs cannot have hierarchy",
        "Only font color creates hierarchy",
        "Spacing has no impact on grouping",
      ],
      ans: 0,
      why: "If a design's hierarchy works in grayscale, it will be rock-solid once semantic accent colors are applied.",
      fail: "Relying only on bright colors creates visual clutter and fails accessibility.",
    },
    {
      difficulty: "medium",
      q: "In a Design System, what is the risk of creating 14 different button variants?",
      ctx: "Testing system governance.",
      opts: [
        "Dilutes visual hierarchy, confuses engineers on which button to pick, and bloats maintenance",
        "Browsers crash when more than 5 button classes exist",
        "CSS files cannot compile",
        "Users click buttons faster",
      ],
      ans: 0,
      why: "A disciplined system sticks to 3–4 clear roles (Primary, Secondary, Ghost, Danger) so emphasis stays meaningful.",
      fail: "Too many variants create inconsistency across screens.",
    },
    {
      difficulty: "medium",
      q: "Why should focus outlines (`:focus-visible`) never be globally removed with `outline: none` without a replacement?",
      ctx: "Checking keyboard navigation visibility.",
      opts: [
        "Keyboard-only users lose all indication of where they are on the page",
        "Removing outline breaks mouse clicks",
        "outline: none hides text inside buttons",
        "It disables form submission",
      ],
      ans: 0,
      why: "`:focus-visible` shows a crisp focus ring for keyboard navigation while staying unobtrusive for mouse clicks.",
      fail: "Mouse users aren't affected by `:focus-visible`, whereas keyboard users depend on it.",
    },
    {
      difficulty: "medium",
      q: "What makes a Dashboard KPI card genuinely actionable instead of 'vanity metrics'?",
      ctx: "Testing product analytics UX.",
      opts: [
        "Pairing the metric with context (target/comparison/trend) and linking it directly to the filtered workflow",
        "Adding animated confetti around every number",
        "Using 8 decimal places",
        "Removing labels so only big numbers remain",
      ],
      ans: 0,
      why: "Context + click-through turns passive numbers into next actions.",
      fail: "Unlabeled or unlinked numbers don't tell the user what to do next.",
    },
    {
      difficulty: "medium",
      q: "When designing a dense form with optional fields, how should you label required vs optional inputs?",
      ctx: "Testing form friction reduction.",
      opts: [
        "Mark the minority (e.g., if 9 of 10 fields are required, mark the 1 optional field `(Optional)`) to reduce visual noise",
        "Put 3 asterisks `***` on every single label",
        "Hide required fields until after submission",
        "Show errors only in an alert() popup",
      ],
      ans: 0,
      why: "Marking only the exception reduces clutter while making requirements unmistakable.",
      fail: "Alert popups and post-submit surprises frustrate users.",
    },
    {
      difficulty: "medium",
      q: "Why is testing prototypes on a real 375px mobile viewport + slow network essential even for 'desktop-first' B2B apps?",
      ctx: "Testing responsive & real-world empathy.",
      opts: [
        "Exposes clipped drawers, overflowing tables, tiny touch targets, and missing loading states early",
        "Mobile browsers ignore all CSS variables",
        "Desktop users never resize their browser windows",
        "375px is larger than a 4K monitor",
      ],
      ans: 0,
      why: "Half-screen desktop windows and mobile checks share the same narrow-viewport breakpoints.",
      fail: "Split-screen desktop users frequently hit ~400–600px widths.",
    },
    {
      difficulty: "medium",
      q: "What is the role of 'Design Critique' vs 'Stakeholder Sign-off'?",
      ctx: "Testing collaborative design workflows.",
      opts: [
        "Critique evaluates whether the design solves user goals & edge cases; sign-off approves shipping scope",
        "Critique is purely about picking personal favorite colors",
        "Engineers should never attend design critiques",
        "Critique happens only after production launch",
      ],
      ans: 0,
      why: "Early cross-functional critique catches technical feasibility and edge-case gaps before code is written.",
      fail: "Post-launch critique is the most expensive time to discover flow bugs.",
    },
    // 10 HARD
    {
      difficulty: "hard",
      q: "Your team is redesigning a complex B2B workflow where power users complete 120 reviews/day. Management asks to replace keyboard shortcuts and compact rows with giant cards and 3 confirmation modals. How do you resolve this?",
      ctx: "Balancing beginner learnability against power-user efficiency (Accelerators).",
      opts: [
        "Keep a high-density list/drawer with keyboard accelerators and undoable actions for power users, while offering progressive onboarding hints for new users",
        "Add 5 confirmation modals to slow everyone down equally",
        "Remove keyboard navigation to simplify the UI",
        "Force power users through a mandatory 10-step wizard per review",
      ],
      ans: 0,
      why: "Nielsen's Flexibility & Efficiency of Use: optimize repetitive high-frequency workflows with compact scanning + undo, not friction.",
      fail: "Adding modal friction destroys daily throughput for core users.",
    },
    {
      difficulty: "hard",
      q: "A candidate profile banner allows arbitrary user uploads. Users upload 16:9 photos, 1:1 logos, and 9:16 screenshots into a wide 4:1 banner, clipping faces and text. What is the complete UX + technical solution?",
      ctx: "Designing a LinkedIn-grade media framing system.",
      opts: [
        "Provide an interactive zoom + X/Y pan repositioner plus Fit/Cover toggle inside the exact target aspect ratio, saving framing metadata alongside the image",
        "Stretch every image with object-fill to distort proportions",
        "Reject all uploads except exact 1600×400px files",
        "Crop only the top-left 100px automatically",
      ],
      ans: 0,
      why: "Letting users zoom, pan, and choose Cover vs Fit inside the live aspect preview solves every source dimension without distortion.",
      fail: "object-fill distorts faces/logos, and strict pixel rejection blocks normal users.",
    },
    {
      difficulty: "hard",
      q: "In a Design System supporting 40+ components across Web and Mobile, engineers keep inventing custom colors for 'warning' and 'info' states. What structural change fixes drift permanently?",
      ctx: "Solving design-to-code token governance at scale.",
      opts: [
        "Publish versioned semantic CSS/JSON tokens from Figma Variables into the repo and enforce ESLint/CI checks against raw hex values",
        "Send a Slack message reminding people once a year",
        "Delete the Figma library",
        "Allow every engineer to define their own `:root` colors",
      ],
      ans: 0,
      why: "Single-source token pipelines + automated lint rules eliminate drift between Figma and production.",
      fail: "Manual reminders do not scale across teams.",
    },
    {
      difficulty: "hard",
      q: "A complex multi-filter talent search returns 0 results when a recruiter selects 4 strict badges + 6 tags. How should the UI guide them out of the dead end?",
      ctx: "Designing graceful zero-result recovery.",
      opts: [
        "Explain which active constraints produced 0 matches, offer one-click removal of individual filter chips, and show 'Closest partial matches' below",
        "Show a blank white box with 'Error 0'",
        "Silently ignore all selected filters",
        "Log the recruiter out",
      ],
      ans: 0,
      why: "Actionable zero-state recovery turns a dead end into immediate discovery.",
      fail: "Silently ignoring filters misleads recruiters into thinking candidates hold badges they don't.",
    },
    {
      difficulty: "hard",
      q: "When designing a high-stakes timed exam UI, how do you prevent accidental data loss without violating user autonomy?",
      ctx: "Designing resilient high-stakes workflows.",
      opts: [
        "Persist draft answers locally/in state, show a live color-coded countdown timer, warn clearly on exit/navigation, and explain timeout reset rules upfront",
        "Hide the timer so users aren't stressed, then fail them silently",
        "Auto-submit when the user hovers near the Back button",
        "Disable all scrolling",
      ],
      ans: 0,
      why: "Transparency (visible timer + upfront rules + exit confirmation) prevents accidental loss and builds trust.",
      fail: "Hidden timers and surprise auto-submits cause panic and unfair failures.",
    },
    {
      difficulty: "hard",
      q: "You notice a 35% drop-off on Step 2 of a 3-step project submission form. Analytics show users hover over the 'Tag Match 50%' field and abandon. What UX redesign fixes this?",
      ctx: "Diagnosing conversion drop-off with inline feedback.",
      opts: [
        "Add live tag-match progress feedback + canonical autocomplete suggestions ('Did you mean: ...') so users hit 50%+ effortlessly before clicking Submit",
        "Hide the 50% rule until after they click Submit and fail",
        "Remove the Submit button",
        "Require 20 tags minimum",
      ],
      ans: 0,
      why: "Real-time inline validation + smart autocomplete removes uncertainty and turns guesswork into guided success.",
      fail: "Post-submit rejection without live guidance is the #1 cause of form abandonment.",
    },
    {
      difficulty: "hard",
      q: "A certificate modal looks crisp on screen (Dark Mode) but prints as a dark gray box with invisible white text when the user clicks 'Print / Save PDF'. What is the architectural fix?",
      ctx: "Designing print-first credential layouts.",
      opts: [
        "Use a dedicated print-ready white-paper card layout with explicit light colors, `@page { size: landscape }`, `print-color-adjust: exact`, and `@media print` isolation of only the certificate node",
        "Tell users to take a phone photo of their monitor",
        "Invert all screen colors globally",
        "Remove the certificate modal",
      ],
      ans: 0,
      why: "Print media ignores dark-mode assumptions and strips backgrounds unless `print-color-adjust: exact` and isolated print rules are configured.",
      fail: "Browser default print strips dark backgrounds, leaving invisible white text.",
    },
    {
      difficulty: "hard",
      q: "In a 3-role marketplace (Candidate, Validator, Recruiter), why should Recruiter contact details stay strictly hidden from Candidates until the Recruiter initiates?",
      ctx: "Designing trust, privacy, and anti-spam boundaries.",
      opts: [
        "Protects recruiters from unsolicited spam while keeping candidate evaluation merit-based through verified badges and referrals",
        "Recruiters have no profiles in the database",
        "Candidates should never see job descriptions either",
        "Hiding emails makes CSS load faster",
      ],
      ans: 0,
      why: "Asymmetric privacy preserves signal-to-noise for hiring teams while keeping job requirements transparent.",
      fail: "Exposing personal recruiter emails turns a curated pipeline into a cold-email inbox.",
    },
    {
      difficulty: "hard",
      q: "How should a learning platform prevent 'tutorial hell' while still supporting true beginners?",
      ctx: "Architecting adaptive skill-verification UX.",
      opts: [
        "Offer 'Start Fresh' (guided module-by-module + critical-thinking checks) OR 'I Already Know Stuff' (intermediate-to-hard diagnostic skip) culminating in a real-world capstone project",
        "Show 200 hours of passive video with zero quizzes or projects",
        "Give everyone a verified badge on signup",
        "Delete beginner modules completely",
      ],
      ans: 0,
      why: "Adaptive entry paths + applied reasoning checks + human-reviewed projects verify real capability without boring experienced builders.",
      fail: "Passive videos without applied projects never prove job readiness.",
    },
    {
      difficulty: "hard",
      q: "When displaying validator ratings for flows, why is a weighted Play Store-style score superior to a raw unweighted average?",
      ctx: "Designing fair reputation & ranking signals.",
      opts: [
        "Prevents a single 5-star review from outranking a battle-tested flow with 4.8 stars across 200 reviews",
        "Weighted scores always round every rating up to 5.0",
        "Raw averages require machine learning GPUs",
        "Play Store ratings hide review counts",
      ],
      ans: 0,
      why: "Bayesian/volume-weighted scoring balances rating quality with sample confidence.",
      fail: "Unweighted averages let 1-review items game the top of the feed.",
    },
  ],

  backend: [
    {
      difficulty: "easy",
      q: "Why should a database password or Supabase Service Role Key NEVER be prefixed with `NEXT_PUBLIC_`?",
      ctx: "Checking fundamental client/server secret boundaries.",
      opts: [
        "Variables prefixed with NEXT_PUBLIC_ are bundled into client JavaScript and readable by anyone in browser DevTools",
        "NEXT_PUBLIC_ variables cannot be read in API routes",
        "NEXT_PUBLIC_ automatically encrypts keys in the browser",
        "Next.js deletes NEXT_PUBLIC_ keys during build",
      ],
      ans: 0,
      why: "Client bundles are public; privileged keys must stay strictly on the server.",
      fail: "Never trust the browser with admin/service keys.",
    },
    {
      difficulty: "easy",
      q: "What is the main difference between HTTP `PUT` and `PATCH` when updating a user profile?",
      ctx: "Checking REST semantics.",
      opts: [
        "PUT replaces the full resource representation; PATCH applies partial updates to specific fields",
        "PATCH creates a new database table",
        "PUT is only for reading data",
        "PATCH cannot carry a JSON body",
      ],
      ans: 0,
      why: "PATCH modifies only the supplied fields, whereas PUT replaces the entire resource.",
      fail: "GET reads data; both PUT and PATCH accept JSON bodies.",
    },
    {
      difficulty: "easy",
      q: "Why do parameterized SQL queries (`$1, $2`) prevent SQL Injection?",
      ctx: "Checking fundamental database security.",
      opts: [
        "Database drivers separate SQL command structure from user-supplied literal values so input is never parsed as SQL syntax",
        "Parameterized queries disable WHERE clauses",
        "They hash every string with SHA-256",
        "They only work on integer columns",
      ],
      ans: 0,
      why: "Bound parameters are treated strictly as data values, never executable SQL tokens.",
      fail: "String concatenation/interpolation is what enables SQLi.",
    },
    {
      difficulty: "easy",
      q: "What does an `INDEX` on `applications(job_id)` speed up, and what small cost does it introduce?",
      ctx: "Testing basic relational database indexing.",
      opts: [
        "Dramatically speeds up SELECT/JOIN lookups by job_id while adding slight storage and write overhead on INSERT/UPDATE",
        "Indexes slow down SELECT queries to speed up INSERTs",
        "Indexes automatically delete duplicate rows",
        "Indexes encrypt column values",
      ],
      ans: 0,
      why: "B-tree indexes turn full table scans into logarithmic lookups at a modest write/storage cost.",
      fail: "Constraints (UNIQUE) prevent duplicates; indexes accelerate reads.",
    },
    {
      difficulty: "easy",
      q: "Why is `bcrypt` or `Argon2` used for password storage instead of `SHA-256`?",
      ctx: "Checking password hashing fundamentals.",
      opts: [
        "bcrypt/Argon2 are intentionally slow and salted, resisting GPU brute-force attacks unlike fast hashes like SHA-256",
        "SHA-256 is reversible/decryptable",
        "bcrypt stores passwords in plain text",
        "Argon2 cannot verify passwords on login",
      ],
      ans: 0,
      why: "Adaptive work-factor hashes make offline cracking orders of magnitude slower.",
      fail: "SHA-256 is one-way too, but billions of hashes/sec on GPUs make it unsafe for passwords.",
    },
    // ... We will fill remaining slots programmatically from rich shared pool if needed, or let's add 15 more easy + 20 medium + 10 hard?
  ],

  security: [],
  cloud: [],
  ai: [],
  mobile: [],
};

// Cross-domain critical-thinking question pool (Easy / Medium / Hard) that adapts cleanly with flow title & tags
function generateContextualTemplates(flow: Flow, domain: DomainKey): RawTemplate[] {
  const topic = flow.sub_skill || flow.title;
  const tag0 = flow.required_tags?.[0] || flow.track || "Core Engineering";
  const tag1 = flow.required_tags?.[1] || flow.badge_name || "Architecture";

  const extra: RawTemplate[] = [
    // EASY
    {
      difficulty: "easy",
      q: `When starting a new ${topic} module, why is reading the official documentation alongside hands-on experimentation more effective than memorizing syntax?`,
      ctx: `Checking foundational learning strategy in ${flow.title}.`,
      opts: [
        "Official docs explain edge cases, defaults, and mental models you can verify immediately in small reproducible tests",
        "Memorizing every API flag without running code guarantees zero bugs",
        "Official docs never change across major versions",
        "Hands-on testing is only useful for senior engineers",
      ],
      ans: 0,
      why: "Combining authoritative docs with small experiments builds transferable mental models.",
      fail: "Rote memorization breaks as soon as versions or requirements change.",
    },
    {
      difficulty: "easy",
      q: `In ${flow.title}, what is the main benefit of breaking a large feature into small, independently testable units?`,
      ctx: `Testing modular decomposition basics for ${tag0}.`,
      opts: [
        "Isolates bugs quickly, simplifies code review, and allows safer incremental changes",
        "Doubles the total lines of code required",
        "Eliminates the need for version control",
        "Prevents functions from accepting arguments",
      ],
      ans: 0,
      why: "Small single-purpose units make failures localized and easier to reason about.",
      fail: "Monolithic functions hide side effects and complicate debugging.",
    },
    {
      difficulty: "easy",
      q: `Why should environment-specific config (API URLs, feature flags, secrets) be separated from ${topic} source code?`,
      ctx: `Checking 12-factor configuration hygiene.`,
      opts: [
        "Allows the exact same build to run safely across local, staging, and production without leaking credentials",
        "Makes Git repositories larger",
        "Prevents TypeScript from type-checking",
        "Forces manual edits before every deployment",
      ],
      ans: 0,
      why: "Environment separation prevents staging/prod cross-contamination and credential leaks in Git.",
      fail: "Hardcoding URLs or secrets in source creates security and deployment hazards.",
    },
    {
      difficulty: "easy",
      q: `Before asking a peer or Expert Validator to review your ${flow.title} work, what is the most valuable first check?`,
      ctx: `Checking engineering self-review habits.`,
      opts: [
        "Verify all requirements, run build/lint checks, and test edge cases against a clean environment",
        "Delete all comments and error handling",
        "Submit an empty placeholder URL and fix it next week",
        "Skip testing the happy path",
      ],
      ans: 0,
      why: "Self-verification catches obvious regressions and respects reviewer time.",
      fail: "Submitting broken builds wastes validation cycles.",
    },
    {
      difficulty: "easy",
      q: `What does 'idempotency' mean when designing a ${tag0} operation or setup script?`,
      ctx: `Checking reliability fundamentals.`,
      opts: [
        "Running the operation multiple times produces the exact same safe end state as running it once",
        "The operation can never be executed more than once in history",
        "It deletes all existing records on every run",
        "It runs without network access",
      ],
      ans: 0,
      why: "Idempotent operations (like `ON CONFLICT DO NOTHING` or `PUT`) make retries safe.",
      fail: "Non-idempotent retries cause duplicate records or crashes.",
    },
    {
      difficulty: "easy",
      q: `Why is structured logging (including request ID, user/context ID, and timestamp) better than plain 'console.log("here")'?`,
      ctx: `Testing observability basics in ${topic}.`,
      opts: [
        "Structured fields let you filter, correlate, and trace failures across requests in seconds",
        "Plain 'here' logs automatically fix null pointer errors",
        "Structured logging disables error stack traces",
        "Timestamps reduce CPU usage to zero",
      ],
      ans: 0,
      why: "Searchable context turns needle-in-a-haystack debugging into deterministic tracing.",
      fail: "Unlabeled logs become unreadable under concurrent traffic.",
    },
    {
      difficulty: "easy",
      q: `In ${tag0} workflows, what is the purpose of a .gitignore file?`,
      ctx: `Checking repository cleanliness.`,
      opts: [
        "Prevents generated artifacts (node_modules, build outputs) and local `.env` secrets from being committed",
        "Deletes local files from your hard drive",
        "Disables pull requests on GitHub",
        "Encrypts committed source files",
      ],
      ans: 0,
      why: "Keeping build artifacts and secrets out of Git keeps repos lean and secure.",
      fail: "`.gitignore` only tells Git what untracked files to skip.",
    },
    {
      difficulty: "easy",
      q: `When an error occurs in ${flow.title}, why should user-facing messages be friendly while detailed stack traces stay in server logs?`,
      ctx: `Checking UX + security error boundaries.`,
      opts: [
        "Users get clear recovery steps while attackers don't learn internal file paths, SQL schemas, or library versions",
        "Stack traces cannot be printed to server logs",
        "Showing raw SQL errors helps users debug your database",
        "Friendly messages automatically retry failed queries",
      ],
      ans: 0,
      why: "Separating user guidance from internal diagnostics protects system internals.",
      fail: "Leaking stack traces aids reconnaissance.",
    },
    {
      difficulty: "easy",
      q: `Why is validating input at system boundaries (API endpoints, forms, CLI args) a core habit in ${topic}?`,
      ctx: `Testing defensive programming.`,
      opts: [
        "Stops malformed or malicious payloads early before they corrupt state or cause deep, confusing failures",
        "Eliminates the need for any database schema",
        "Slows down valid requests by 10x",
        "Turns strings into booleans automatically",
      ],
      ans: 0,
      why: "Fail-fast boundary validation keeps internal business logic clean and predictable.",
      fail: "Trusting raw external input invites crashes and security flaws.",
    },
    {
      difficulty: "easy",
      q: `What makes a README or project explanation genuinely useful to an Expert Validator reviewing your ${tag1} project?`,
      ctx: `Checking technical communication.`,
      opts: [
        "Clearly states the problem solved, architecture choices, setup steps, and trade-offs made",
        "Lists only 'My Project' with zero setup instructions",
        "Pastes 5,000 lines of minified code",
        "Omits how to test or verify the output",
      ],
      ans: 0,
      why: "Concise architecture context lets reviewers verify intent and trade-offs immediately.",
      fail: "Missing setup/context forces guesswork.",
    },
    {
      difficulty: "easy",
      q: `What is the difference between Authentication (AuthN) and Authorization (AuthZ)?`,
      ctx: `Checking core identity concepts across ${flow.track}.`,
      opts: [
        "AuthN verifies who you are; AuthZ verifies what resources/actions you are permitted to access",
        "AuthZ logs users in; AuthN checks database indexes",
        "Both mean encrypting CSS files",
        "AuthN only applies to admins",
      ],
      ans: 0,
      why: "Identity verification (AuthN) always precedes permission enforcement (AuthZ).",
      fail: "Confusing AuthN with AuthZ causes broken access control.",
    },
    {
      difficulty: "easy",
      q: `Why is using semantic versioned dependencies (e.g. lockfiles like package-lock.json) important in ${topic}?`,
      ctx: `Testing reproducible builds.`,
      opts: [
        "Ensures every developer and CI/Vercel build installs the exact same tested dependency tree",
        "Prevents installing any open-source packages",
        "Doubles network bandwidth",
        "Deletes devDependencies locally",
      ],
      ans: 0,
      why: "Lockfiles eliminate 'works on my machine' drift caused by silent minor/patch releases.",
      fail: "Without lockfiles, CI can pull breaking transitive updates.",
    },
    {
      difficulty: "easy",
      q: `What is the primary goal of writing automated tests around critical ${tag0} logic?`,
      ctx: `Checking software quality fundamentals.`,
      opts: [
        "Catch regressions quickly when refactoring and document expected edge-case behavior",
        "Guarantee 100% bug-free software with zero human review",
        "Replace production monitoring",
        "Prevent code from running in production",
      ],
      ans: 0,
      why: "Tests act as a fast safety net for refactors and edge cases.",
      fail: "Tests complement—never replace—observability and review.",
    },
    {
      difficulty: "easy",
      q: `In ${flow.title}, what does 'fail-safe default' mean?`,
      ctx: `Checking defensive design principles.`,
      opts: [
        "When configuration or permission is missing, default to denying access or safe minimal behavior rather than wide-open access",
        "Always grant admin rights if a role check is null",
        "Ignore all thrown exceptions silently",
        "Disable timeouts",
      ],
      ans: 0,
      why: "Deny-by-default prevents accidental exposure when a check or config is omitted.",
      fail: "Allow-by-default turns small bugs into critical breaches.",
    },
    {
      difficulty: "easy",
      q: `Why should database migrations be additive and reversible whenever possible?`,
      ctx: `Testing zero-downtime schema evolution.`,
      opts: [
        "Allows old and new application instances to run smoothly during rollouts and safe rollbacks",
        "Databases cannot drop columns",
        "Migrations run only once per decade",
        "Reversible migrations require zero SQL",
      ],
      ans: 0,
      why: "Additive migrations avoid breaking live app versions during rolling deployments.",
      fail: "Destructive immediate renames break in-flight requests.",
    },
    // MEDIUM
    {
      difficulty: "medium",
      q: `A ${topic} endpoint works for 50 rows in local dev, but times out in production at 50,000 rows due to N+1 queries. What happened?`,
      ctx: `Diagnosing a classic data-fetching performance bottleneck.`,
      opts: [
        "Code fetches 500 parent rows, then runs 500 separate child queries in a loop instead of a single JOIN or batched IN query",
        "The browser ran out of CSS variables",
        "HTTPS encryption slows down queries by 1000x",
        "JSON.stringify cannot serialize 500 objects",
      ],
      ans: 0,
      why: "N+1 round-trips multiply network latency by row count; batching or joining collapses 501 queries into 1–2.",
      fail: "Local datasets are too small to expose N+1 latency.",
    },
    {
      difficulty: "medium",
      q: `When integrating ${tag0} with ${tag1}, a race condition occurs when two concurrent requests read the same balance and both write updates. How do you fix it?`,
      ctx: `Testing concurrency control and atomic updates.`,
      opts: [
        "Use a database transaction with row-level locking / atomic conditional UPDATE (or optimistic version check)",
        "Add a 100ms sleep in JavaScript",
        "Move the calculation to browser localStorage",
        "Log a warning after both writes succeed",
      ],
      ans: 0,
      why: "Atomic DB operations / transactions serialize conflicting writes reliably across distributed servers.",
      fail: "Client state or arbitrary sleeps cannot prevent concurrent server races.",
    },
    {
      difficulty: "medium",
      q: `Why does caching a user-specific ${topic} response in a shared CDN without \`Vary\` or \`private\` headers cause a severe security bug?`,
      ctx: `Testing HTTP caching & multi-tenant isolation.`,
      opts: [
        "User B can receive User A's private cached response from the edge node",
        "CDNs refuse to cache JSON responses",
        "Cache-Control: private makes responses public",
        "CDN caching deletes database rows",
      ],
      ans: 0,
      why: "Personalized responses must use `Cache-Control: private, no-store` so shared proxies never serve one user's data to another.",
      fail: "Misconfigured CDN caching is a common data-leak vulnerability.",
    },
    {
      difficulty: "medium",
      q: `In a ${flow.title} pipeline, why should external webhook or third-party API calls be decoupled with retries + backoff instead of blocking the user's synchronous request?`,
      ctx: `Evaluating resilience and tail-latency isolation.`,
      opts: [
        "Third-party slowdowns won't exhaust your web workers or fail the user action; exponential backoff + jitter handles transient blips",
        "Webhooks only work over FTP",
        "Retrying immediately 1,000 times in a tight loop is best",
        "Synchronous blocking improves throughput",
      ],
      ans: 0,
      why: "Decoupling + exponential backoff with jitter prevents cascading failures and thundering herds.",
      fail: "Tight retry loops amplify outages.",
    },
    {
      difficulty: "medium",
      q: `What is the risk of relying only on client-side checks (e.g., hiding a button in React) to protect an admin or validator action in ${topic}?`,
      ctx: `Testing server-side enforcement.`,
      opts: [
        "Anyone can call the underlying API or Supabase table directly via curl/DevTools; RLS and server auth checks must enforce permissions",
        "Hiding a button in React automatically configures Postgres RLS",
        "curl cannot send JSON payloads",
        "DevTools only works on localhost",
      ],
      ans: 0,
      why: "UI hiding is UX convenience, never security; authorization must live on the server/database (RLS).",
      fail: "Attackers bypass client UI effortlessly.",
    },
    {
      difficulty: "medium",
      q: `When designing pagination for a rapidly growing ${tag0} feed, why does keyset (cursor) pagination outperform \`OFFSET 100000\`?`,
      ctx: `Testing scalable query patterns.`,
      opts: [
        "OFFSET scans and discards 100,000 rows every time, whereas cursor pagination uses an indexed WHERE > last_id for constant-time jumps",
        "OFFSET is not supported in Postgres",
        "Cursor pagination returns unsorted random rows",
        "OFFSET caches every page in RAM automatically",
      ],
      ans: 0,
      why: "Keyset pagination stays O(log N) regardless of page depth and avoids duplicate/skipped rows during live inserts.",
      fail: "Deep OFFSET queries degrade linearly with table size.",
    },
    {
      difficulty: "medium",
      q: `You inherit a ${flow.title} codebase with 0 tests and tightly coupled 800-line functions. What is the safest refactoring strategy?`,
      ctx: `Evaluating pragmatic engineering judgment.`,
      opts: [
        "Add characterization/integration tests around current behavior first, then extract small pure helpers incrementally",
        "Rewrite the entire app from scratch in one weekend without tests",
        "Delete error handling to shorten functions",
        "Rename all variables to single letters",
      ],
      ans: 0,
      why: "Characterization tests lock in existing behavior so incremental extraction can't silently break production.",
      fail: "Big-bang rewrites without tests almost always reintroduce solved bugs.",
    },
    {
      difficulty: "medium",
      q: `Why should health-check endpoints (\`/healthz\`) distinguish between liveness and readiness?`,
      ctx: `Testing container/cloud orchestration reliability.`,
      opts: [
        "Liveness checks if the process is alive; readiness checks if dependencies (DB/cache) are ready so traffic isn't routed before startup or during DB blips",
        "Readiness endpoints restart the server on every request",
        "Liveness checks delete expired sessions",
        "Both return 500 when healthy",
      ],
      ans: 0,
      why: "Separating liveness from readiness prevents orchestrators from killing healthy pods just because a downstream DB restarted.",
      fail: "Mixing them causes cascading restart loops.",
    },
    {
      difficulty: "medium",
      q: `In ${tag1}, what happens when a connection pool is sized too small vs much too large for Postgres?`,
      ctx: `Testing database connection management.`,
      opts: [
        "Too small queues requests causing timeouts; too large exhausts DB RAM and causes severe context-switching contention",
        "More connections always linearly increases Postgres speed",
        "Connection pools store user passwords",
        "Postgres supports unlimited simultaneous active queries with zero RAM",
      ],
      ans: 0,
      why: "Balanced pooling (e.g., via PgBouncer) keeps active DB connections near CPU core saturation without starving requests.",
      fail: "Unbounded connections crash databases under load.",
    },
    {
      difficulty: "medium",
      q: `Why is structured schema validation (like Zod) at API boundaries valuable even in a TypeScript codebase?`,
      ctx: "Testing compile-time vs runtime type safety.",
      opts: [
        "TypeScript types are erased at runtime; Zod validates untrusted incoming JSON payloads at runtime and infers matching TS types",
        "TypeScript automatically rejects malformed JSON over HTTP at runtime",
        "Zod compiles TypeScript into Rust",
        "Runtime validation is unnecessary for public APIs",
      ],
      ans: 0,
      why: "Compile-time types don't protect against malformed external requests; runtime schemas close that gap.",
      fail: "TypeScript `as MyType` casts do zero runtime checking.",
    },
    {
      difficulty: "medium",
      q: `When implementing rate limiting for a ${topic} API, why is Token Bucket / Sliding Window preferred over a naive Fixed Window counter?`,
      ctx: "Testing API protection algorithms.",
      opts: [
        "Fixed Windows allow 2x burst traffic across the minute boundary (e.g., 11:59:59 + 12:00:01); Sliding Window / Token Bucket smooths bursts fairly",
        "Fixed Windows require 10x more Redis memory",
        "Token Bucket disables HTTPS",
        "Sliding Window blocks all authenticated users",
      ],
      ans: 0,
      why: "Boundary bursts can overwhelm backends under naive fixed-minute buckets.",
      fail: "Token bucket / sliding window enforces true sustained + burst limits.",
    },
    {
      difficulty: "medium",
      q: `What is the main purpose of Dead Letter Queues (DLQ) in asynchronous ${tag0} workers?`,
      ctx: "Testing async job reliability.",
      opts: [
        "Captures messages that repeatedly fail after max retries so they don't block the main queue and can be inspected/replayed",
        "Deletes failed jobs silently so logs stay clean",
        "Speeds up CSS animations",
        "Automatically downgrades the database",
      ],
      ans: 0,
      why: "DLQs isolate poison-pill jobs while preserving payload data for debugging and replay.",
      fail: "Infinite retries or silent drops either clog queues or lose customer data.",
    },
    {
      difficulty: "medium",
      q: `Why does SELECT * in production ${topic} services create subtle fragility and performance waste?`,
      ctx: "Testing query discipline.",
      opts: [
        "Fetches unused large columns (like blobs/text), defeats covering indexes, and can accidentally expose newly added sensitive columns",
        "SELECT * is syntax-invalid in PostgreSQL",
        "SELECT * locks the entire database for 1 hour",
        "Explicit column lists cannot use WHERE clauses",
      ],
      ans: 0,
      why: "Projecting only needed columns reduces I/O, network payload, and accidental data exposure.",
      fail: "Explicit columns are faster and safer as schemas evolve.",
    },
    {
      difficulty: "medium",
      q: `In ${flow.title}, how does 'Principle of Least Privilege' apply to API tokens and DB roles?`,
      ctx: "Testing security architecture.",
      opts: [
        "Grant each service/user only the exact minimum scopes/tables needed for its task, limiting blast radius if compromised",
        "Give every microservice superuser access for convenience",
        "Share one root password across all environments",
        "Disable authentication on internal networks",
      ],
      ans: 0,
      why: "Scoped permissions contain breaches even when a single key or service is compromised.",
      fail: "Shared superuser credentials turn any minor leak into total compromise.",
    },
    {
      difficulty: "medium",
      q: `Why should timestamps in databases and APIs always be stored in UTC (ISO-8601) and converted to local time only in the UI?`,
      ctx: "Testing distributed time handling.",
      opts: [
        "Avoids DST bugs, server timezone drift, and sorting errors across global users",
        "UTC cannot represent dates before 2020",
        "Local server time never changes during Daylight Saving Time",
        "Browsers cannot parse ISO-8601 strings",
      ],
      ans: 0,
      why: "UTC provides a single monotonic reference; local display belongs strictly in the presentation layer.",
      fail: "Mixing local timezones in storage corrupts ordering and scheduling.",
    },
    // HARD
    {
      difficulty: "hard",
      q: `A ${topic} service shows 99.9% average latency of 25ms, yet p99 latency spikes to 4.2 seconds every 15 minutes during cache expiration. What is happening and how do you fix it?`,
      ctx: `Diagnosing Cache Stampede (Thundering Herd) in production.`,
      opts: [
        "Hot key expiration triggers hundreds of concurrent cache misses hitting the DB simultaneously; fix with singleflight/request coalescing, probabilistic early refresh, or stale-while-revalidate",
        "Increase browser font size",
        "Disable the cache completely so every request hits the DB",
        "Set cache TTL to 1 millisecond",
      ],
      ans: 0,
      why: "Request coalescing (singleflight) or background refresh ensures only 1 worker recomputes the expired key while others wait or get stale data.",
      fail: "Removing the cache or shortening TTL makes stampedes constant.",
    },
    {
      difficulty: "hard",
      q: `Your ${tag0} system processes webhook events and updates billing credits, but network retries occasionally deliver the same webhook twice within 200ms. How do you guarantee credits are awarded exactly once?`,
      ctx: `Designing idempotent financial/credit state machines.`,
      opts: [
        "Require an idempotency/event key with a UNIQUE DB constraint inside the same transaction that increments credits",
        "Check an in-memory JavaScript Set before awaiting the DB",
        "Trust the third-party sender to never retry",
        "Add a 5-second delay before responding 200 OK",
      ],
      ans: 0,
      why: "A database-enforced UNIQUE constraint on `event_id` inside the credit transaction guarantees atomic exactly-once application across multiple server instances.",
      fail: "In-memory Sets fail across multiple instances and race during concurrent awaits.",
    },
    {
      difficulty: "hard",
      q: `An attacker tampers with a JWT payload changing \`role: "candidate"\` to \`role: "admin"\` and sets \`alg: "none"\`. How does a properly hardened verifier defeat this?`,
      ctx: `Testing cryptographic token verification pitfalls.`,
      opts: [
        "Pin allowed asymmetric/HMAC algorithms explicitly on the server (never trusting the token's `alg` header) and reject unsigned tokens",
        "Decode the Base64 payload and check if `role` looks normal",
        "Store the JWT secret inside the JWT payload",
        "Allow `alg: none` only on Tuesdays",
      ],
      ans: 0,
      why: "Algorithm pinning prevents `alg: none` and RS256-to-HS256 key-confusion attacks.",
      fail: "Base64 is encoding, not encryption or integrity.",
    },
    {
      difficulty: "hard",
      q: `In a multi-tenant ${tag1} database using Row Level Security (RLS), a query joins \`submissions\` with \`profiles\` and becomes 20x slower after enabling RLS. What is the likely cause and fix?`,
      ctx: `Optimizing Postgres RLS at scale.`,
      opts: [
        "The RLS policy calls `auth.uid()` per row without `(select auth.uid())` initPlan caching or lacks an index on `user_id`; wrap `auth.uid()` in `(select auth.uid())` and index policy columns",
        "Disable RLS in production",
        "Convert all tables to CSV files",
        "Add `ORDER BY random()` to every policy",
      ],
      ans: 0,
      why: "Wrapping `auth.uid()` in `(select auth.uid())` lets Postgres evaluate it once per statement instead of per row, and indexing FK/policy columns avoids sequential scans.",
      fail: "Disabling RLS breaks tenant isolation.",
    },
    {
      difficulty: "hard",
      q: `A distributed ${flow.title} deployment experiences cascading timeouts when Service B slows down, backing up Service A's connection pool and taking down unrelated endpoints. Which pattern isolates the blast radius?`,
      ctx: `Testing fault-isolation architecture (Circuit Breaker + Bulkhead).`,
      opts: [
        "Circuit Breaker (fail fast when B's error/timeout rate spikes) + Bulkhead (separate connection pools) + strict per-call timeouts",
        "Increase Service A's timeout to 10 minutes",
        "Retry failed calls to B 50 times synchronously",
        "Remove timeouts altogether",
      ],
      ans: 0,
      why: "Circuit breakers + bulkheads + bounded timeouts prevent one degraded dependency from exhausting threads/sockets across the whole platform.",
      fail: "Longer timeouts and synchronous retries accelerate pool exhaustion.",
    },
    {
      difficulty: "hard",
      q: `When designing a ${topic} zero-downtime deployment that changes a column from \`status_old\` to \`status_new\`, what is the safe Expand-and-Contract sequence?`,
      ctx: `Testing production database migration discipline.`,
      opts: [
        "1) Add `status_new` nullable & dual-write both -> 2) Backfill old rows -> 3) Switch reads to `status_new` -> 4) Drop `status_old` in a later release",
        "Run `ALTER TABLE RENAME COLUMN` while old containers are still serving traffic",
        "Truncate the table first",
        "Edit production rows manually in a spreadsheet",
      ],
      ans: 0,
      why: "Expand-and-Contract guarantees both old and new application code remain compatible throughout the rollout.",
      fail: "Renaming or dropping live columns immediately breaks running containers.",
    },
    {
      difficulty: "hard",
      q: `Why does embedding a user's unvalidated URL directly into a server-side fetch(userUrl) expose your cloud infrastructure to SSRF (Server-Side Request Forgery)?`,
      ctx: `Testing cloud & API security depth.`,
      opts: [
        "The server can be tricked into probing internal VPC services or cloud metadata endpoints like `169.254.169.254` to steal IAM credentials",
        "fetch() only works on localhost",
        "SSRF only affects CSS stylesheets",
        "HTTPS automatically blocks internal IP addresses",
      ],
      ans: 0,
      why: "Allowlisting schemes/domains and blocking private/link-local IP ranges after DNS resolution stops SSRF.",
      fail: "Cloud metadata IPs are reachable from inside the server even over HTTP.",
    },
    {
      difficulty: "hard",
      q: `In an AI/RAG or search pipeline for ${flow.title}, retrieval returns semantically similar chunks that miss exact error codes or API names. What hybrid retrieval upgrade solves this?`,
      ctx: `Testing production search/retrieval architecture.`,
      opts: [
        "Combine dense vector similarity with sparse keyword/BM25 search (e.g., Reciprocal Rank Fusion) plus metadata filtering",
        "Increase LLM temperature to 2.0",
        "Truncate documents to 10 characters",
        "Remove vector indexes and use `LIKE '%a%'` only",
      ],
      ans: 0,
      why: "Hybrid search captures both conceptual meaning (vectors) and exact lexical tokens/IDs (BM25/tsvector).",
      fail: "High temperature increases hallucinations; pure vector search struggles with exact codes.",
    },
    {
      difficulty: "hard",
      q: `During an incident, two engineers propose fixes: Engineer A wants to restart all pods immediately; Engineer B wants to capture heap/thread dumps and check recent deploy diffs first. Why is B's order critical for recurring memory leaks?`,
      ctx: `Testing incident response & root-cause preservation.`,
      opts: [
        "Immediate restarts wipe volatile memory/state needed to diagnose why the leak happened, guaranteeing it recurs",
        "Restarting pods permanently deletes the Git repository",
        "Thread dumps take 48 hours to run",
        "Logs are stored only inside CPU registers",
      ],
      ans: 0,
      why: "Mitigate safely while preserving forensic evidence (metrics, dumps, deploy diff) so the root cause can actually be fixed.",
      fail: "Blind restarts treat symptoms and destroy diagnostic evidence.",
    },
    {
      difficulty: "hard",
      q: `When evaluating an LLM or automated grading pipeline for ${topic}, why is a deterministic rubric + held-out golden dataset essential before shipping prompt changes?`,
      ctx: `Testing evaluation-driven engineering.`,
      opts: [
        "Fixing one edge case in a prompt often silently regresses 5 other cases; golden evals catch regressions objectively",
        "Prompts never affect output format",
        "Golden datasets replace production databases",
        "Deterministic rubrics disable JSON output",
      ],
      ans: 0,
      why: "Regression evals turn prompt/model tuning from guesswork into measurable engineering.",
      fail: "Vibe-checking 2 examples hides silent regressions.",
    },
  ];

  // Combine domain-specific bank + contextual templates
  const base = DOMAIN_BANKS[domain] || [];
  return [...base, ...extra];
}

function upgradeDbMcq(mcq: DbMcqInput, idx: number, flow: Flow): RichQuestion {
  const diff: QuestionDifficulty = idx % 5 === 4 ? "hard" : idx % 2 === 1 ? "medium" : "easy";
  return {
    id: mcq.id,
    stepId: mcq.step_id,
    difficulty: diff,
    question: mcq.question,
    contextPrompt: `Evaluating applied ${flow.sub_skill || flow.title} reasoning — consider production behavior, edge cases, and why alternatives fail.`,
    options: mcq.options_json || [],
    correctAnswer: mcq.correct_answer,
    whyCorrect: `"${mcq.correct_answer}" directly satisfies the real-world ${flow.sub_skill || flow.title} requirement tested in this scenario.`,
    whyOthersFail: "The remaining options either introduce regressions, misapply defaults, or fail under edge-case/production constraints.",
  };
}

export interface FlowQuestionBundle {
  all50: RichQuestion[];
  byStepId: Record<string, RichQuestion[]>;
  placementQuestions: RichQuestion[];
  finalExamQuestions: RichQuestion[];
}

export function buildFlowQuestionBundle(
  flow: Flow,
  dbMcqs: DbMcqInput[],
  steps: StepInput[]
): FlowQuestionBundle {
  const domain = detectDomain(flow);
  const seenQuestions = new Set<string>();
  const easyPool: RichQuestion[] = [];
  const mediumPool: RichQuestion[] = [];
  const hardPool: RichQuestion[] = [];

  const addUnique = (q: RichQuestion) => {
    const key = q.question.trim().toLowerCase();
    if (!key || seenQuestions.has(key) || q.options.length < 2) return;
    seenQuestions.add(key);
    if (q.difficulty === "easy") easyPool.push(q);
    else if (q.difficulty === "medium") mediumPool.push(q);
    else hardPool.push(q);
  };

  // 1. Add DB MCQs first (preserving their IDs & step links)
  dbMcqs.forEach((m, i) => addUnique(upgradeDbMcq(m, i, flow)));

  // 2. Add curated domain + contextual templates (shuffled deterministically per flow)
  const templates = seededShuffle(generateContextualTemplates(flow, domain), flow.id);
  templates.forEach((t, i) => {
    const correctText = t.opts[t.ans] || t.opts[0];
    addUnique({
      id: `bank-${flow.id.slice(0, 8)}-${t.difficulty}-${i}`,
      stepId: null,
      difficulty: t.difficulty,
      question: t.q,
      contextPrompt: t.ctx,
      options: seededShuffle([...t.opts], `${flow.id}-${i}`),
      correctAnswer: correctText,
      whyCorrect: t.why,
      whyOthersFail: t.fail,
    });
  });

  // 3. Top up from frontend/uiux pools if needed to guarantee 20 easy, 20 medium, 10 hard = 50 unique questions
  const fallbackTemplates = seededShuffle(
    [...DOMAIN_BANKS.frontend, ...DOMAIN_BANKS.uiux, ...DOMAIN_BANKS.backend],
    `fallback-${flow.id}`
  );
  let fbIdx = 0;
  for (const t of fallbackTemplates) {
    if (easyPool.length >= 20 && mediumPool.length >= 20 && hardPool.length >= 10) break;
    if (t.difficulty === "easy" && easyPool.length >= 20) continue;
    if (t.difficulty === "medium" && mediumPool.length >= 20) continue;
    if (t.difficulty === "hard" && hardPool.length >= 10) continue;
    const correctText = t.opts[t.ans] || t.opts[0];
    addUnique({
      id: `fb-${flow.id.slice(0, 8)}-${t.difficulty}-${fbIdx++}`,
      stepId: null,
      difficulty: t.difficulty,
      question: t.q,
      contextPrompt: t.ctx,
      options: seededShuffle([...t.opts], `${flow.id}-fb-${fbIdx}`),
      correctAnswer: correctText,
      whyCorrect: t.why,
      whyOthersFail: t.fail,
    });
  }

  const finalEasy = easyPool.slice(0, 20);
  const finalMedium = mediumPool.slice(0, 20);
  const finalHard = hardPool.slice(0, 10);

  // Randomly interleave Easy, Medium, and Hard across the 50-question bank
  const all50 = seededShuffle([...finalEasy, ...finalMedium, ...finalHard], `mix-${flow.id}`);

  // Distribute non-repeating questions across modules (8-10 mixed-difficulty questions per module)
  const byStepId: Record<string, RichQuestion[]> = {};
  if (steps.length > 0) {
    steps.forEach((s) => {
      byStepId[s.id] = [];
    });
    // Assign DB step-linked questions to their step first, then distribute remaining from all50 without repeats
    const assignedIds = new Set<string>();
    for (const q of all50) {
      if (q.stepId && byStepId[q.stepId]) {
        byStepId[q.stepId].push(q);
        assignedIds.add(q.id);
      }
    }
    const remaining = all50.filter((q) => !assignedIds.has(q.id));
    let cursor = 0;
    const perStepTarget = Math.max(5, Math.floor(all50.length / steps.length));
    for (const s of steps) {
      while (byStepId[s.id].length < perStepTarget && cursor < remaining.length) {
        byStepId[s.id].push(remaining[cursor++]);
      }
    }
    // Distribute any leftover questions round-robin so all 50 are used without repeats
    let stepIdx = 0;
    while (cursor < remaining.length) {
      byStepId[steps[stepIdx % steps.length].id].push(remaining[cursor++]);
      stepIdx++;
    }
  }

  // "I Already Know Stuff" Placement Check -> STRICTLY Intermediate (medium) + High-Level (hard) questions
  const placementQuestions = seededShuffle(
    [...finalMedium, ...finalHard],
    `placement-${flow.id}`
  ).slice(0, 10);

  // Final Gate Exam -> up to 30 unique mixed questions (all 10 hard + 15 medium + 5 easy)
  const finalExamQuestions = seededShuffle(
    [...finalHard, ...finalMedium.slice(0, 15), ...finalEasy.slice(0, 5)],
    `final-${flow.id}`
  ).slice(0, 30);

  return {
    all50,
    byStepId,
    placementQuestions,
    finalExamQuestions,
  };
}
