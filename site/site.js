"use strict";

// A static print of the Studio dial. No playback, audio permissions or timers.
(() => {
  const canvas = document.getElementById("tides");
  function drawArt() {
    if (!canvas) return;
    const dark = getComputedStyle(root).colorScheme === "dark";
    const c = canvas.getContext("2d");
    const angle = Math.PI * 2;
    let state = 74;
    const noise = () => (state = state * 16807 % 2147483647) / 2147483647;
    c.setTransform(2, 0, 0, 2, 620, 527);
    c.clearRect(-310, -264, 620, 540);
    const circle = (r, fill) => {
      c.fillStyle = fill;
      c.beginPath(); c.arc(0, 0, r, 0, angle); c.fill();
    };
    const arc = (r, from, to, width, stroke) => {
      c.beginPath(); c.arc(0, 0, r, from, to);
      c.lineWidth = width; c.strokeStyle = stroke; c.stroke();
    };
    const gradient = (g, stops) => {
      for (const [at, color] of stops) g.addColorStop(at, color);
      return g;
    };
    circle(262, gradient(c.createRadialGradient(0, 0, 80, 0, 0, 262),
      [[0,dark ? "#6969c667" : "#b9b4ed94"], [.76,dark ? "#727abb20" : "#c1c6f747"], [1,"#9492dd00"]]));

    // The wave entering and leaving the disc is derived from WelcomeArt.qml.
    for (const side of [-1, 1]) {
      c.save(); c.scale(side, 1);
      const ink = gradient(c.createLinearGradient(128, 0, 310, 0), [
        [0,"#7b78c900"], [.32,dark ? "#9585e120" : "#7583e319"],
        [.65,dark ? "#a9b6e593" : "#6861b692"], [1,"#979ce000"]]);
      for (let i = 0; i < 29; ++i) {
        c.beginPath();
        for (let x=120; x<=310; x+=2) {
          const t = (x-120)/190;
          const y = Math.cos(t*7.1+i*.065)*34 + 10*Math.sin(t*15.8-i*.074)
            + (i-14)*2.7 + Math.sin(t*5.1)*28;
          c.lineTo(x,side*y);
        }
        c.lineWidth = .95; c.strokeStyle = ink; c.stroke();
      }
      c.restore();
    }
    c.lineCap = "round";
    const start = Math.PI*.675, sweep = Math.PI*1.65;
    const dial = dark ? "#bccff3" : "#586da5";
    arc(240,start,start+sweep,1.35,dark?"#555e7c":"#bcc1d7");
    arc(240,start,start+sweep*.735,2.5,dial);
    for (let i=0;i<=100;i++) {
      const theta=start+sweep*i/100, r=i%10 ? 226 : 219;
      c.lineWidth = i%10 ? 1.1 : 1.9;
      c.strokeStyle = i<=73 ? dial : dark?"#6a7390":"#a4acca";
      c.beginPath();
      c.moveTo(r*Math.cos(theta),r*Math.sin(theta));
      c.lineTo(231*Math.cos(theta),231*Math.sin(theta)); c.stroke();
    }
    c.save();
    c.rotate(start+sweep*.735); c.translate(240,0);
    circle(8,dark?"#20243a":"#f5f6fc"); circle(5,dial);
    c.restore();
    const spectrum = gradient(c.createLinearGradient(-120,-180,120,190), dark
      ? [[0,"#a6dff6"],[.48,"#c7cafa"],[1,"#e8bce4"]]
      : [[0,"#4885b5"],[.48,"#6960b3"],[1,"#b56da7"]]);
    for (let i=0;i<180;i++) {
      const t = angle*i/180;
      const intensity = .25+.23*Math.cos(4*t-.9)+.12*Math.sin(9*t)+.11*Math.cos(t*15)+.16*Math.cos(7*t);
      const r=160 + Math.max(0, intensity)*44 + noise()*19;
      c.strokeStyle = spectrum; c.lineWidth = 3.1;
      c.beginPath(); c.moveTo(154*Math.cos(t),154*Math.sin(t)); c.lineTo(r*Math.cos(t),r*Math.sin(t)); c.stroke();
    }
    c.save();
    c.shadowBlur=46; c.shadowOffsetY=16; c.shadowColor=dark?"#090b1dd9":"#41426d54";
    circle(144,"#23283f");
    c.restore();
    for (let i=0;i<7;i++) arc(131+i*2,0,angle,.55,i%2?"#677392":"#414564");

    // The original sun and thirteen ridges from the desktop demo_art().
    c.save();
    c.beginPath(); c.arc(0,0,131,0,angle); c.clip();
    circle(132, gradient(c.createLinearGradient(0,-130,0,65),[
      [0,"#4051a1"], [.37,"#9178bc"], [.64,"#f4a8a6"], [1,"#ffdfb2"]]));
    c.translate(25,-34);
    circle(81,gradient(c.createRadialGradient(0,0,28,0,0,81), [[0,"#ffce9982"],[1,"#ffc29600"]]));
    circle(28,"#ffe1b0");
    c.translate(-25,34);
    for (let i=0;i<13;i++) {
      c.beginPath();
      for (let px=-132;px<=132;px++) {
        const x=px/131;
        const ridge = -.24+i*.105+.09*Math.sin(x*3.4+i*.54)
          +.065*Math.cos(x*6-i*.16)+.018*Math.sin(x*18+i);
        c.lineTo(px,ridge*131);
      }
      c.lineTo(132,135); c.lineTo(-132,135); c.closePath();
      c.fillStyle="rgb("+(117-i*7.65)+","+(119-i*6.83)+","+(177-i*8.67)+")";
      c.fill();
      c.strokeStyle="#ffdedb80"; c.lineWidth=.86; c.stroke();
    }
    for (let i=0;i<24000;i++) {
      c.fillStyle=i%2?"#fff1df18":"#17072a17";
      c.fillRect(noise()*264-132,noise()*264-132,.7,.7);
    }
    c.restore();
    arc(131,0,angle,1.5,"#d9dffdba");
  }
  const root = document.documentElement;
  const theme = document.getElementById("theme");
  const scheme = matchMedia("(prefers-color-scheme: dark)");
  function paintTheme() {
    theme.value = root.dataset.theme || "system";
    theme.parentElement.title = "外观 · " + theme.selectedOptions[0].textContent;
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--base").trim();
    drawArt();
  }
  theme.onchange = () => {
    if (theme.value === "system") delete root.dataset.theme;
    else root.dataset.theme = theme.value;
    try { localStorage.setItem("audimate.theme", theme.value); } catch {}
    paintTheme();
  };
  scheme.addEventListener("change", paintTheme);
  window.addEventListener("storage", event => {
    if (event.key !== "audimate.theme") return;
    if (event.newValue === "dark" || event.newValue === "light") root.dataset.theme = event.newValue;
    else delete root.dataset.theme;
    paintTheme();
  });
  paintTheme();
  const links = document.querySelectorAll(".contents a");
  if (links.length) {
    const sections = [...links].map(link => document.querySelector(link.hash));
    let current;
    function mark() {
      const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
      const i = end ? sections.length-1 : sections.reduce((last,s,n) => s.getBoundingClientRect().top < innerHeight * .33 ? n : last,0);
      if (i === current) return;
      current = i;
      links.forEach((link,n) => {
        if (n === i) link.setAttribute("aria-current","location");
        else link.removeAttribute("aria-current");
      });
    }
    window.addEventListener("scroll", mark, {passive:true});
    window.addEventListener("resize", mark);
    mark();
  }
})();
