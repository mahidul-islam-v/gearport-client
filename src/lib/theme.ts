export const themeStorageKey = "gearport-theme-v1";
export const themeInitialization = `try{document.documentElement.dataset.theme=localStorage.getItem("${themeStorageKey}")==="dark"?"dark":"light"}catch{}`;
