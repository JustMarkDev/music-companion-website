import type { Lang } from "../../src/i18n.ts";
import { playlist, type Track } from "../../src/songs.ts";

let lang: Lang = "en";

export const selectLang = (next: Lang) => {
  lang = next;
};

const linesAreTimed = (track: Track) => {
  let previous = -1;
  for (let index = 0; index < track.lines.length; index += 1) {
    const line = track.lines[index];
    if (line.at <= previous) return false;
    if (line.at < 0) return false;
    if (line.at >= track.duration) return false;
    if (line.text.length === 0) return false;
    previous = line.at;
  }
  return true;
};

const tracksAreWellFormed = () => {
  const tracks = playlist(lang);
  if (tracks.length !== 4) return false;
  const expectedLineCounts: number[] = [8, 7, 6, 6];
  for (let index = 0; index < tracks.length; index += 1) {
    const track = tracks[index];
    if (track.title.length === 0) return false;
    if (track.artist.length === 0) return false;
    if (track.duration <= 0) return false;
    if (track.lines.length !== expectedLineCounts[index]) return false;
    if (!linesAreTimed(track)) return false;
  }
  return true;
};

export const playlistShape = () => tracksAreWellFormed();

export const playlistTitles = () => {
  const tracks = playlist(lang);
  for (let index = 0; index < tracks.length; index += 1) {
    for (let other = index + 1; other < tracks.length; other += 1) {
      if (tracks[index].title === tracks[other].title) return false;
    }
  }
  if (lang === "en") {
    if (tracks[0].title !== "Midnight Driver") return false;
    if (tracks[2].title !== "Paper Planes") return false;
    if (tracks[0].lines[0].text !== "Headlights on the empty road") return false;
  } else {
    if (tracks[0].title !== "Strade di notte") return false;
    if (tracks[2].title !== "Aeroplani di carta") return false;
    if (tracks[0].lines[0].text !== "Le luci della strada") return false;
  }
  return (
    tracks[1].title === "夜明けの列車" &&
    tracks[3].title === "Sal de mar" &&
    tracks[3].artist === "Inés Calvo" &&
    tracks[1].artist === "Hoshino Rei"
  );
};

export const playlistWordTiming = () => {
  const tracks = playlist(lang);
  if (!tracks[0].wordTimed) return false;
  if (!tracks[1].wordTimed) return false;
  if (tracks[2].wordTimed) return false;
  if (!tracks[3].wordTimed) return false;
  for (let index = 0; index < tracks[1].lines.length; index += 1) {
    const line = tracks[1].lines[index];
    if (!line.roman) return false;
    if (line.roman.length === 0) return false;
  }
  for (let index = 0; index < tracks[3].lines.length; index += 1) {
    const line = tracks[3].lines[index];
    if (!line.translation) return false;
    if (line.translation.length === 0) return false;
  }
  return true;
};

export const playlistTranslation = () => {
  const tracks = playlist(lang);
  const translated = tracks[3];
  const expectedFirst =
    lang === "en" ? "I walk barefoot along the shore" : "Cammino scalza lungo la riva";
  const expectedLast = lang === "en" ? "moonlight in my heart" : "luce di luna nel cuore";
  return (
    translated.lines[0].translation === expectedFirst &&
    translated.lines[translated.lines.length - 1].translation === expectedLast
  );
};
