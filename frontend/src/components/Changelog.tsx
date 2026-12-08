import "./Changelog.css";

interface ChangelogEntry {
  date: string;
  changes: string[];
}

const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    date: "2026-12-08",
    changes: [
      "Add night sheet sizing options to prevent overflowing",
      "Add the ability to see Travellers, Fabled & Loric, and Jinxes on the night sheet",
      "Logos can now sit to the side of the title, keeping the title centred",
    ],
  },
  {
    date: "2026-12-07",
    changes: [
      "Add ability to export / import script library",
      "Add (beta) support for other languages",
    ],
  },
  {
    date: "2026-12-03",
    changes: [
      "Logos can now be adjusted and styled",
      "Greatly improved script saving functionality",
    ],
  },
  {
    date: "2026-11-15",
    changes: [
      "Greatly reduce generated PDF file sizes",
      "Add option to hide fabled/lorics on character sheet",
      "Custom character names now keep their original capitalisation",
    ],
  },
  {
    date: "2026-07-09",
    changes: ["Add paste button on mobile"],
  },
  {
    date: "2026-04-30",
    changes: [
      "Use official icons again (Thank you TPI!)",
      "Add support for Ventriloquist, Knaves, and God of Ug Lorics",
      "Add Community Created Content badge to scripts",
    ],
  },
  {
    date: "2026-02-16",
    changes: [
      "Reduced PDF file sizes by optimising background images",
      "Reduced network load by duplicating repeated pages client-side",
    ],
  },
  {
    date: "2026-02-08",
    changes: [
      "Removed copyrighted material, and content that broke TOS",
      "Added font selection with a number of open source fonts",
      "Added ability to link custom icons and font",
    ],
  },
  {
    date: "2026-01-30",
    changes: [
      "Added share button, letting users generate unique links to their scripts",
      "Fixed some minor typography issues, where text used the wrong punctuation",
    ],
  },
  {
    date: "2026-01-27",
    changes: [
      "Added script logo support",
      "Added the ability to download a fancy script as an image, for easier sharing to Reddit etc.",
      "Fixed some ability typos (Thank you Heather!)",
    ],
  },
  {
    date: "2026-01-21",
    changes: [
      "Added half-size Teensyville support",
      "Fixed a bug that was stopping server-side generation from working",
    ],
  },
  {
    date: "2026-01-18",
    changes: ["Added support for Zenomancer, Hindu and Pope lorics"],
  },
  {
    date: "2026-01-16",
    changes: [
      "Added print dimensions options to customize the size and margins of the character sheets for printing.",
      "Added support for Letter paper size, used by countries such as Canada, the Phillippines and the USA.",
      "Improved UI to make it cleaner and less cluttered",
    ],
  },
  {
    date: "2026-01-14",
    changes: [
      "Added the option to have an info sheet on the back of the character sheet, which can display night order, jinxes, recommended travellers and base player counts, similar to the official script tool.",
      "Added the changelog :) ",
    ],
  },
  {
    date: "2026-01-10",
    changes: [
      "Bootlegger rules are now displayed alongside the loric",
      "Night orders now work with custom characters",
    ],
  },
  {
    date: "2025-12-20",
    changes: [
      "Jinx icons can now be displayed alongside character names, not just in the jinx section",
    ],
  },
];

// Filter entries from the last 3 weeks
function getRecentChanges(): ChangelogEntry[] {
  const now = new Date();
  const fourWeeksAgo = new Date(now.getTime() - 4 * 7 * 24 * 60 * 60 * 1000);

  return CHANGELOG_ENTRIES.filter((entry) => {
    const entryDate = new Date(entry.date);
    return entryDate >= fourWeeksAgo;
  });
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-UK", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function isWithinLastWeek(dateString: string): boolean {
  const now = new Date();
  const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const entryDate = new Date(dateString);
  return entryDate >= oneWeekAgo;
}

export function Changelog() {
  const recentChanges = getRecentChanges();

  if (recentChanges.length === 0) {
    return null;
  }

  return (
    <div className="changelog">
      <h3 className="changelog-title">Recent Updates</h3>
      <div className="changelog-entries">
        {recentChanges.map((entry, index) => {
          const isRecent = index === 0 && isWithinLastWeek(entry.date);
          return (
            <div
              key={index}
              className={`changelog-entry ${
                isRecent ? "changelog-entry-recent" : ""
              }`}
            >
              <div className="changelog-date">{formatDate(entry.date)}</div>
              <ul className="changelog-list">
                {entry.changes.map((change, changeIndex) => (
                  <li key={changeIndex} className="changelog-item">
                    {change}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
