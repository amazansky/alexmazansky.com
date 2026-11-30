import React from "react";
import { highlight } from "sugar-high";
import A from "./app/components/A";
import PhotoRow from "./app/components/photo-row";
import ZoomableImage from "./app/components/zoomable-image";
import { EmergentAttendeeReferralChart } from "./app/posts/(components)/AttendeeReferralChart";
import {
  MoodEnergyByWeekdayChart,
  MoodEnergyOverTimeChart,
  MoodValenceByWeekdayChart,
  MoodValenceOverTimeChart,
} from "./app/posts/(components)/MoodCharts";
import SevenHillsMinimap, {
  RouteStop,
} from "./app/posts/(components)/SevenHillsMinimap";
import {
  GuestsOverTimeChart,
  LeaderboardChart,
} from "./app/posts/(components)/RattyChallengeCharts";

function Table({ data }) {
  let headers = data.headers.map((header, index) => (
    <th key={index}>{header}</th>
  ));
  let rows = data.rows.map((row, index) => (
    <tr key={index}>
      {row.map((cell, cellIndex) => (
        <td key={cellIndex}>{cell}</td>
      ))}
    </tr>
  ));

  return (
    <table>
      <thead>
        <tr>{headers}</tr>
      </thead>
      <tbody>{rows}</tbody>
    </table>
  );
}

function Code({ children, ...props }) {
  let codeHTML = highlight(children);
  return <code dangerouslySetInnerHTML={{ __html: codeHTML }} {...props} />;
}

function slugify(str) {
  return str
    .toString()
    .toLowerCase()
    .trim() // Remove whitespace from both ends of a string
    .replace(/\s+/g, "-") // Replace spaces with -
    .replace(/&/g, "-and-") // Replace & with 'and'
    .replace(/[^\w\-]+/g, "") // Remove all non-word characters except for -
    .replace(/\-\-+/g, "-"); // Replace multiple - with single -
}

function createHeading(level) {
  const Heading = ({ children }) => {
    let slug = slugify(children);
    return React.createElement(
      `h${level}`,
      { id: slug },
      [
        React.createElement("a", {
          href: `#${slug}`,
          key: `link-${slug}`,
          className: "anchor",
        }),
      ],
      children
    );
  };

  Heading.displayName = `Heading${level}`;

  return Heading;
}

function Dinkus() {
  return (
    <div className="dinkus" aria-label="Section break">
      * * *
    </div>
  );
}

export function useMDXComponents(
  components: { [key: string]: React.ComponentType<any> } = {}
) {
  return {
    h1: createHeading(1),
    h2: createHeading(2),
    h3: createHeading(3),
    h4: createHeading(4),
    h5: createHeading(5),
    h6: createHeading(6),
    Image: ZoomableImage,
    PhotoRow,
    SevenHillsMinimap,
    RouteStop,
    a: A,
    code: Code,
    hr: Dinkus,
    Table,
    AttendeeReferralChart: EmergentAttendeeReferralChart,
    GuestsOverTimeChart,
    LeaderboardChart,
    MoodEnergyOverTimeChart,
    MoodValenceOverTimeChart,
    MoodEnergyByWeekdayChart,
    MoodValenceByWeekdayChart,
    ...components,
  };
}
