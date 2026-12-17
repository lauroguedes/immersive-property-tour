import chapters from '../chapters.json'

export { chapters }
export const last = chapters.length - 1
export const chapterAt = (percent: number) =>
  chapters.reduce((i, c, j) => (percent >= c.from ? j : i), 0)
