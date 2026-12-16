import { useState } from "preact/hooks";
import { CloseIcon } from "./ui";
import "./AnnouncementBanner.css";

const DISMISSED_KEY = "announcementDismissed:tpi-statement";
const VIDEO_URL = "https://youtu.be/JkvF0vLmvtE";

function isDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED_KEY) === "true";
  } catch {
    return false;
  }
}

export function AnnouncementBanner() {
  const [visible, setVisible] = useState(() => !isDismissed());

  if (!visible) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISSED_KEY, "true");
    } catch {
      // Storage unavailable: hide for this session only
    }
    setVisible(false);
  };

  return (
    <div
      className="announcement-banner"
      role="region"
      aria-label="Announcement"
    >
      <div className="announcement-banner-content">
        <p>
          <strong>
            Statement from Ben Burns about the Current State of TPI:
          </strong>{" "}
          <a href={VIDEO_URL} target="_blank" rel="noopener noreferrer">
            {VIDEO_URL}
          </a>
        </p>
        <p>
          Please reconsider your monetary support of Blood on the Clocktower
        </p>
      </div>
      <button
        type="button"
        className="announcement-banner-dismiss"
        onClick={dismiss}
        aria-label="Dismiss announcement"
      >
        <CloseIcon />
      </button>
    </div>
  );
}
