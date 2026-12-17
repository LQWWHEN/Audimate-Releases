// Purely visual Studio dial. The gradient, tick marks and simulated bands
// share one coordinate system with the annular hit target. No audio source.
(() => {
  const root = document.documentElement;
  const tau = Math.PI*2;
  const start = Math.PI*.675, sweep = Math.PI*1.65;
  const gradient = (g, stops) => {
    for (const [at, color] of stops) g.addColorStop(at, color);
    return g;
  };

  // The fine grain and the thirteen ridges stay still as the ribbon moves.
  function drawCover(dark) {
    const c = document.getElementById("sunset").getContext("2d");
    const angle = tau;
    let state = 74;
    const noise = () => (state = state * 16807 % 2147483647) / 2147483647;
    c.setTransform(2, 0, 0, 2, 360, 360);
    c.clearRect(-180, -180, 360, 360);
    const circle = (r, fill) => {
      c.fillStyle = fill;
      c.beginPath(); c.arc(0, 0, r, 0, angle); c.fill();
    };
    const arc = (r, from, to, width, stroke) => {
      c.beginPath(); c.arc(0, 0, r, from, to);
      c.lineWidth = width; c.strokeStyle = stroke; c.stroke();
    };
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
  function createArt(canvas) {
    const c = canvas.getContext("2d");
    const ring = document.getElementById("amplitude");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let dark, width, waveInk, halo, fill, edge;
    let time = 0, last = null, frame = 0, visible = false;
    let level = Number(ring.getAttribute("aria-valuenow"));
    let amplitude = level;
    let dragging = null, hover = false;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.height) return;
      // Use a little supersampling on ordinary displays, but cap the cost on phones.
      const density = Math.min(2, Math.max(1.5, devicePixelRatio));
      canvas.width = Math.round(rect.width*density);
      canvas.height = Math.round(rect.height*density);
      const scale = canvas.height/510;
      width = canvas.width/(scale*2);
      c.setTransform(scale, 0, 0, scale, canvas.width/2, canvas.height/2);
      palette();
    }

    function palette() {
      const next = getComputedStyle(root).colorScheme === "dark";
      if (dark !== next) drawCover(next);
      dark = next;
      halo = gradient(c.createRadialGradient(0,0,78,0,0,255), [
        [0,dark ? "#6969c667" : "#b9b4ed94"], [.75,dark ? "#727abb2e" : "#c1c6f747"], [1,"#9492dd00"]]);
      waveInk = c.createLinearGradient(-width,0,width,0);
      // Long, soft tails at both edges. The waves pass behind the disc.
      const stops = [[0,"00"],[.04,"0a"],[.1,"54"],[.16,"b0"],[.22,"6a"],[.5-70/width,"00"]];
      for (const [t,alpha] of stops) {
        waveInk.addColorStop(t,(dark?"#96bff6":"#556ac8")+alpha);
        waveInk.addColorStop(1-t,(dark?"#d5b8fd":"#9366bc")+alpha);
      }
      fill = gradient(c.createRadialGradient(0,0,144,0,0,213), dark
        ? [[0,"#868ae53b"],[.46,"#b2b1fc96"],[1,"#e4d9ffea"]]
        : [[0,"#6966bb32"],[.46,"#847bd3a6"],[1,"#ac91e1de"]]);
      edge = gradient(c.createLinearGradient(-135,-135,135,135),dark
        ? [[0,"#a6dff6"],[.5,"#c7cafa"],[1,"#efbfe8"]]
        : [[0,"#3779bc"],[.5,"#6559b8"],[1,"#b75da3"]]);
      draw();
    }

    function drawWaves() {
      c.beginPath();
      // Scale the whole envelope, including the distance between traces.
      // At zero one stroke replaces all 29 coincident paths.
      const gain = amplitude / 74;
      if (!gain) {
        c.moveTo(-width,0);
        c.lineTo(width,0);
      }
      // A shared travelling phase keeps both sides moving to the right.
      for (let i=-14;gain && i<=14;i++) {
        const p = i/14;
        const drift = 1+.21*Math.sin(time*.49+p*.6);
        for (let x=-width; x<=width; x+=3) {
          if (x>-140 && x<140) continue;
          const a = (x-25*time)*.031;
          const y = 37*drift*Math.sin(a+p*.94)
            + 16*Math.sin((x-14*time)*.057-p*.51)
            + 24*Math.cos((x-19*time)*.014+p)
            + p*(38+7*Math.sin(time*.36));
          if (x===-width || (x>=140 && x<143)) c.moveTo(x,y*gain);
          else c.lineTo(x,y*gain);
        }
      }
      c.lineWidth = 1.05;
      c.globalAlpha = 1+Math.min(1,gain)*.14*(Math.cos(time*.46)-1);
      c.strokeStyle = waveInk;
      c.stroke();
      c.globalAlpha = 1;
    }

    // As in client/disc.py, mirror the bands, smooth adjacent peaks and
    // connect their midpoints with quadratic curves to close the outline.
    const count = 144;
    const bands = new Float32Array(count);
    const xs = new Float32Array(count), ys = new Float32Array(count);
    const phases = Array.from({length:count/2+1},(_,i)=>i*2.399963+1.7*Math.sin(i*4.17));
    function drawSpectrum() {
      for (let i=0;i<=count/2;i++) {
        const a = tau*i/count;
        const swell = .5+.5*Math.cos(5*a-.7+.42*Math.sin(time*.63))
          *(.8+.2*Math.sin(2*a+time*.78));
        const beat = .5+.5*Math.sin(phases[i]+time*(1.5+.55*Math.sin(i*7)));
        const peak = .5+.5*Math.cos(13*a+time*1.27+.9*Math.sin(4*a-time*.63));
        bands[i] = bands[(count-i)%count] = Math.min(1,.035+.36*swell+.36*beat**3+.33*peak**2);
      }
      for (let i=0;i<count;i++) {
        const strength = .82*bands[i]+.09*(bands[(i+count-1)%count]+bands[(i+1)%count]);
        const r = 147 + amplitude*.67*strength;
        const a = tau*i/count + time*.134 - .92;
        xs[i] = Math.cos(a)*r;
        ys[i] = Math.sin(a)*r;
      }
      c.beginPath();
      c.moveTo((xs[count-1]+xs[0])/2,(ys[count-1]+ys[0])/2);
      for (let i=0;i<count;i++) {
        const next = (i+1)%count;
        c.quadraticCurveTo(xs[i],ys[i],(xs[i]+xs[next])/2,(ys[i]+ys[next])/2);
      }
      c.closePath();
      c.lineWidth=1.8; c.strokeStyle=edge; c.stroke();
      c.moveTo(144,0); c.arc(0,0,144,0,tau);
      c.fillStyle=fill; c.fill("evenodd");
    }

    function drawDial() {
      const dial = dark ? "#bccff3" : "#586da5";
      const theta = start+sweep*level/100;
      c.lineCap = "round";
      c.lineWidth = 1.35; c.strokeStyle = dark?"#555e7c":"#bcc1d7";
      c.beginPath(); c.arc(0,0,240,start,start+sweep); c.stroke();
      c.lineWidth = 2.5; c.strokeStyle = dial;
      c.beginPath(); c.arc(0,0,240,start,theta); c.stroke();
      for (let i=0;i<=100;i++) {
        const a = start+sweep*i/100, r = i%10 ? 226 : 219;
        c.lineWidth = i%10 ? 1.1 : 1.9;
        c.strokeStyle = i<=level ? dial : dark?"#6a7390":"#a4acca";
        c.beginPath();
        c.moveTo(r*Math.cos(a),r*Math.sin(a));
        c.lineTo(231*Math.cos(a),231*Math.sin(a)); c.stroke();
      }
      const x=240*Math.cos(theta), y=240*Math.sin(theta);
      const active = dragging!==null || hover;
      c.fillStyle = dark?"#151827":"#f5f6fc";
      c.beginPath(); c.arc(x,y,active?12:9,0,tau); c.fill();
      c.fillStyle = active ? dark?"#e2d8ff":"#5846a2" : dial;
      c.beginPath(); c.arc(x,y,active?9:6,0,tau); c.fill();
    }

    function draw() {
      c.clearRect(-width,-255,width*2,510);
      c.fillStyle=halo; c.fillRect(-255,-255,510,510);
      // Back to front. The semi-transparent ribbon sits above the waves.
      drawWaves();
      drawSpectrum();
      drawDial();
    }
    function animate(now) {
      // Slow ambient motion does not need every frame on 120/144 Hz displays.
      if (last===null || now-last>=15.5) {
        const dt=last===null ? 0 : Math.min(now-last,80);
        time+=dt/1000;
        amplitude+=(level-amplitude)*(1-Math.exp(-dt/90));
        if (Math.abs(level-amplitude)<.1) amplitude=level;
        last=now;
        draw();
      }
      frame=amplitude || level ? requestAnimationFrame(animate) : 0;
    }
    function sync() {
      if (visible && !document.hidden && !reduced.matches && (level || amplitude)) {
        if (!frame) frame=requestAnimationFrame(animate);
      } else {
        cancelAnimationFrame(frame);
        frame=0; last=null;
        if (amplitude!==level) { amplitude=level; draw(); }
      }
    }

    function set(value) {
      level=Math.max(0,Math.min(100,Math.round(value)));
      ring.setAttribute("aria-valuenow",level);
      ring.setAttribute("aria-valuetext",level+"%");
      sync();
      draw();
    }
    // Clip the HTML slider itself so touch-action only applies near the rim.
    // A stroke on an SVG path can hand the drag back to the page on Android.
    const hit = [];
    for (const r of [276,204]) {
      for (let i=0;i<=80;i++) {
        const a=start-.06+(sweep+.12)*(r>240 ? i : 80-i)/80;
        const x=50+100*r*Math.cos(a)/620, y=50+100*r*Math.sin(a)/(510*1.1);
        hit.push(x.toFixed(2)+"% "+y.toFixed(2)+"%");
      }
    }
    ring.style.clipPath="polygon("+hit.join(",")+")";
    function adjust(e,initial=false) {
      const box = canvas.getBoundingClientRect();
      const dx = e.clientX-box.left-box.width/2, dy = e.clientY-box.top-box.height/2;
      if (Math.hypot(dx,dy)<box.height*.26) return;
      const angle = (Math.atan2(dy,dx)-start+tau)%tau;
      if (angle>sweep) {
        const atEnd = initial ? angle<(sweep+tau)/2 : level>50;
        set(atEnd ? 100 : 0);
      } else {
        const next=100*angle/sweep;
        if (initial || Math.abs(next-level)<70) set(next);
      }
    }
    ring.onpointerdown = e => {
      if (!e.isPrimary || e.button!==0) return;
      dragging=e.pointerId;
      ring.setPointerCapture(dragging);
      adjust(e,true);
    };
    ring.onpointermove = e => { if (e.pointerId===dragging) adjust(e); };
    ring.onlostpointercapture = () => { dragging=null; draw(); };
    ring.onpointerenter = e => { hover=e.pointerType==="mouse"; draw(); };
    ring.onpointerleave = () => { hover=false; draw(); };
    ring.onkeydown = e => {
      const step={ArrowUp:1,ArrowRight:1,ArrowLeft:-1,ArrowDown:-1,PageUp:10,PageDown:-10,Home:-100,End:100};
      if (!Object.hasOwn(step,e.key) || e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault(); set(level+step[e.key]);
    };

    resize();
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([entry])=>{ visible=entry.isIntersecting; sync(); }).observe(canvas);
    reduced.addEventListener("change",sync);
    document.addEventListener("visibilitychange",sync);
    return palette;
  }

  const canvas = document.getElementById("tides");
  const paintArt = canvas && createArt(canvas);
  const theme = document.getElementById("theme");
  const scheme = matchMedia("(prefers-color-scheme: dark)");
  function paintTheme() {
    theme.value = root.dataset.theme || "system";
    theme.parentElement.title = "外观 · " + theme.selectedOptions[0].textContent;
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--base").trim();
    paintArt?.();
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
