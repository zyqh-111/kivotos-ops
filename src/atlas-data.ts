export function loadAtlasData() {
  return Promise.all([
    import('../data/cn/students.min.json'),
    import('../data/cn/localization.min.json'),
    import('../data/cn/equipment.min.json'),
  ])
}
