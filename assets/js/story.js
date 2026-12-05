/* Presentation-only interaction layer. All values come from data/derived/*.csv. */
(function () {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = reducedMotion ? 0 : 650;
  const colors = {
    navy: "#14283F",
    blue: "#527B9B",
    amber: "#D18A45",
    muted: "#64717D",
    grid: "#DFE2E2",
    gray: "#CDD3D6",
    paper: "#F7F5F0"
  };
  let annual = [], lighting = [], alcoholLighting = [], counties = [], model = [], topology = null;
  let annualYear = 2016;
  let mapMode = "count";
  let selectedCounty = "";
  let alcoholMode = "share";

  const fmtInt = d3.format(",d");
  const fmtPct = d3.format(".1%" );
  const fmtPct2 = d3.format(".2%" );
  const fmtOR = d3.format(".2f");

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));
  const num = (value) => +value;
  const setText = (selector, value) => { const node = $(selector); if (node) node.textContent = value; };
  const transition = (selection) => duration ? selection.transition().duration(duration) : selection;

  function svgRoot(selector, width = 760, height = 380) {
    const container = $(selector);
    if (!container) return null;
    d3.select(container).selectAll("*").remove();
    return d3.select(container).append("svg")
      .attr("viewBox", `0 0 ${width} ${height}`)
      .attr("role", "img")
      .attr("focusable", "false");
  }

  function addTitle(svg, text) {
    svg.append("title").text(text);
  }

  function hydrateNarrative(overview) {
    $$('[data-stat="n_total"]').forEach(el => el.textContent = fmtInt(overview.n_total));
    $$('[data-stat="n_fatal"]').forEach(el => el.textContent = fmtInt(overview.n_fatal));
    $$('[data-stat="n_serious_injury"]').forEach(el => el.textContent = fmtInt(overview.n_serious_injury));
    $$('[data-stat="nighttime_gap_pp"]').forEach(el => el.textContent = `${num(overview.nighttime_gap_pp).toFixed(2)} percentage points`);
    $$('[data-lighting="Daytime"]').forEach(el => el.textContent = fmtPct(num(overview.daylight_share)));
    $$('[data-lighting="Nighttime"]').forEach(el => el.textContent = fmtPct(num(overview.nighttime_share)));
    const modelAlcohol = model.find(d => d.label === "Alcohol involvement");
    $$('[data-model="Alcohol involvement"]').forEach(el => el.textContent = `${fmtOR(num(modelAlcohol.odds_ratio))}×`);
    annual.forEach(row => $$(`[data-annual="${row.year}"]`).forEach(el => el.textContent = fmtPct(num(row.fatal_share))));
  }

  function drawAnnual(step = 0) {
    const svg = svgRoot("#annual-chart");
    if (!svg || !annual.length) return;
    addTitle(svg, "Annual fatal share among recorded severe crashes, 2016 to 2025");
    const margin = { top: 28, right: 22, bottom: 48, left: 58 };
    const width = 760 - margin.left - margin.right;
    const height = 380 - margin.top - margin.bottom;
    const x = d3.scaleLinear().domain([2016, 2025]).range([margin.left, margin.left + width]);
    const y = d3.scaleLinear().domain([.20, .40]).range([margin.top + height, margin.top]);
    const line = d3.line().x(d => x(num(d.year))).y(d => y(num(d.fatal_share)));

    [0.2, 0.25, 0.3, 0.35, 0.4].forEach(tick => {
      svg.append("line").attr("class", "grid-line").attr("x1", margin.left).attr("x2", margin.left + width).attr("y1", y(tick)).attr("y2", y(tick));
      svg.append("text").attr("class", "axis-tick").attr("x", margin.left - 10).attr("y", y(tick) + 4).attr("text-anchor", "end").text(d3.format(".0%")(tick));
    });
    const xAxis = d3.axisBottom(x).tickValues(d3.range(2016, 2026)).tickFormat(d3.format("d"));
    svg.append("g").attr("transform", `translate(0,${margin.top + height})`).call(xAxis).call(g => g.selectAll("text").attr("class", "axis-tick").attr("dy", "1.5em")).call(g => g.select("path").attr("stroke", "#AFB8BD"));
    svg.append("text").attr("class", "axis-label").attr("x", margin.left + width / 2).attr("y", 370).attr("text-anchor", "middle").text("Crash year");

    const path = svg.append("path").datum(annual).attr("d", line).attr("fill", "none").attr("stroke", colors.blue).attr("stroke-width", 3).attr("stroke-linecap", "round");
    const length = path.node().getTotalLength();
    path.attr("stroke-dasharray", `${length} ${length}`).attr("stroke-dashoffset", length);
    transition(path).attr("stroke-dashoffset", 0);

    svg.selectAll(".annual-point").data(annual).enter().append("circle")
      .attr("class", "annual-point")
      .attr("cx", d => x(num(d.year)))
      .attr("cy", d => y(num(d.fatal_share)))
      .attr("r", d => d.year === 2016 ? 6 : 4.5)
      .attr("fill", d => d.year === 2016 ? colors.amber : colors.navy)
      .attr("opacity", d => step >= 2 && d.year === 2016 ? .18 : 1);

    if (step === 1 || step === 3) {
      const row = annual.find(d => num(d.year) === 2016);
      svg.append("line").attr("x1", x(2016)).attr("x2", x(2016)).attr("y1", y(num(row.fatal_share)) - 12).attr("y2", margin.top).attr("stroke", colors.amber).attr("stroke-dasharray", "3 3");
      svg.append("text").attr("class", "focus-text").attr("x", x(2016) + 10).attr("y", margin.top + 2).text("2016 stands apart");
    }
    const selected = annual.find(d => num(d.year) === annualYear) || annual[0];
    setText("#annual-detail", `${selected.year}: ${fmtPct2(num(selected.fatal_share))} fatal share · ${fmtInt(num(selected.fatal_n))} fatal of ${fmtInt(num(selected.n))} recorded severe crashes · 95% interval ${fmtPct2(num(selected.ci_lower))}–${fmtPct2(num(selected.ci_upper))}`);
  }

  function drawLighting(step = 0) {
    const svg = svgRoot("#lighting-chart");
    if (!svg || !lighting.length) return;
    addTitle(svg, "Fatal share in daylight versus nighttime recorded severe crashes");
    const margin = { top: 28, right: 24, bottom: 60, left: 58 };
    const width = 760 - margin.left - margin.right;
    const height = 350 - margin.top - margin.bottom;
    const x = d3.scaleBand().domain(["Daytime", "Nighttime"]).range([margin.left, margin.left + width]).padding(.46);
    const y = d3.scaleLinear().domain([0, .4]).range([margin.top + height, margin.top]);
    [0, .1, .2, .3, .4].forEach(tick => {
      svg.append("line").attr("class", "grid-line").attr("x1", margin.left).attr("x2", margin.left + width).attr("y1", y(tick)).attr("y2", y(tick));
      svg.append("text").attr("class", "axis-tick").attr("x", margin.left - 10).attr("y", y(tick) + 4).attr("text-anchor", "end").text(d3.format(".0%")(tick));
    });
    const bars = svg.selectAll(".lighting-bar").data(lighting).enter().append("rect").attr("class", "lighting-bar")
      .attr("x", d => x(d.lighting)).attr("width", x.bandwidth()).attr("y", d => y(num(d.fatal_share))).attr("height", d => y(0) - y(num(d.fatal_share)))
      .attr("rx", 2).attr("fill", d => d.lighting === "Nighttime" ? colors.amber : colors.blue)
      .attr("opacity", d => step === 0 && d.lighting === "Nighttime" ? .34 : 1);
    transition(bars).attr("opacity", 1);
    svg.append("g").attr("transform", `translate(0,${margin.top + height})`).call(d3.axisBottom(x)).call(g => g.selectAll("text").attr("class", "axis-tick").attr("dy", "2em")).call(g => g.select("path").attr("stroke", "#AFB8BD"));
    lighting.forEach(d => svg.append("text").attr("class", "focus-text").attr("x", x(d.lighting) + x.bandwidth() / 2).attr("y", y(num(d.fatal_share)) - 10).attr("text-anchor", "middle").text(fmtPct(num(d.fatal_share))));
    if (step >= 1) {
      const day = lighting.find(d => d.lighting === "Daytime");
      const night = lighting.find(d => d.lighting === "Nighttime");
      svg.append("text").attr("class", "focus-text").attr("x", x("Nighttime") + x.bandwidth() / 2).attr("y", margin.top + 8).attr("text-anchor", "middle").text(`+${(100 * (num(night.fatal_share) - num(day.fatal_share))).toFixed(2)} pp`);
    }
    const day = lighting.find(d => d.lighting === "Daytime");
    const night = lighting.find(d => d.lighting === "Nighttime");
    setText("#lighting-detail", `Daylight: ${fmtPct2(num(day.fatal_share))} (${fmtInt(num(day.n))} records) · Nighttime: ${fmtPct2(num(night.fatal_share))} (${fmtInt(num(night.n))} records)`);
  }

  function drawAlcohol(step = 0) {
    const svg = svgRoot("#alcohol-chart");
    if (!svg || !alcoholLighting.length) return;
    addTitle(svg, "Alcohol involvement and lighting subgroup comparison");
    const margin = { top: 28, right: 20, bottom: 70, left: 58 };
    const width = 760 - margin.left - margin.right;
    const height = 390 - margin.top - margin.bottom;
    const x = d3.scaleBand().domain(["Daytime", "Nighttime"]).range([margin.left, margin.left + width]).padding(.30);
    const inner = d3.scaleBand().domain(["0", "1"]).range([0, x.bandwidth()]).padding(.18);
    const maxValue = alcoholMode === "share" ? .44 : d3.max(alcoholLighting, d => num(d.n)) * 1.08;
    const y = d3.scaleLinear().domain([0, maxValue]).range([margin.top + height, margin.top]);
    const ticks = alcoholMode === "share" ? [.0, .1, .2, .3, .4] : d3.ticks(0, d3.max(alcoholLighting, d => num(d.n)), 4);
    ticks.forEach(tick => {
      svg.append("line").attr("class", "grid-line").attr("x1", margin.left).attr("x2", margin.left + width).attr("y1", y(tick)).attr("y2", y(tick));
      svg.append("text").attr("class", "axis-tick").attr("x", margin.left - 10).attr("y", y(tick) + 4).attr("text-anchor", "end").text(alcoholMode === "share" ? d3.format(".0%")(tick) : fmtInt(tick));
    });
    const value = d => alcoholMode === "share" ? num(d.fatal_share) : num(d.n);
    const bars = svg.selectAll(".alcohol-bar").data(alcoholLighting).enter().append("rect").attr("class", "alcohol-bar")
      .attr("x", d => x(d.lighting) + inner(String(d.alcohol))).attr("width", inner.bandwidth())
      .attr("y", d => y(value(d))).attr("height", d => y(0) - y(value(d))).attr("rx", 2)
      .attr("fill", d => d.alcohol === 1 ? colors.amber : colors.blue)
      .attr("opacity", d => step === 0 && d.alcohol === 1 ? .22 : ((step === 2 && d.lighting === "Nighttime") || (step === 3 && d.lighting === "Daytime") ? .28 : 1));
    transition(bars).attr("opacity", 1);
    svg.append("g").attr("transform", `translate(0,${margin.top + height})`).call(d3.axisBottom(x)).call(g => g.selectAll("text").attr("class", "axis-tick").attr("dy", "2em")).call(g => g.select("path").attr("stroke", "#AFB8BD"));
    ["Daytime", "Nighttime"].forEach(light => {
      const no = alcoholLighting.find(d => d.lighting === light && num(d.alcohol) === 0);
      const yes = alcoholLighting.find(d => d.lighting === light && num(d.alcohol) === 1);
      const isFocus = (step === 2 && light === "Daytime") || (step === 3 && light === "Nighttime");
      if (alcoholMode === "share") {
        svg.append("line").attr("x1", x(light) + inner("0") + inner.bandwidth() / 2).attr("x2", x(light) + inner("1") + inner.bandwidth() / 2).attr("y1", y(num(no.fatal_share))).attr("y2", y(num(yes.fatal_share))).attr("stroke", isFocus ? colors.navy : "#9aa8b0").attr("stroke-width", isFocus ? 3 : 1.5).attr("opacity", step < 2 || isFocus ? 1 : .35);
        const gap = 100 * (num(yes.fatal_share) - num(no.fatal_share));
        svg.append("text").attr("class", "focus-text").attr("x", x(light) + x.bandwidth() / 2).attr("y", y(Math.max(num(no.fatal_share), num(yes.fatal_share))) - 10).attr("text-anchor", "middle").attr("opacity", step >= 2 ? 1 : .65).text(`+${gap.toFixed(2)} pp`);
      }
    });
    alcoholLighting.forEach(d => {
      if (alcoholMode === "share") svg.append("text").attr("class", "axis-label").attr("x", x(d.lighting) + inner(String(d.alcohol)) + inner.bandwidth() / 2).attr("y", y(value(d)) - 6).attr("text-anchor", "middle").text(fmtPct(num(d.fatal_share)));
    });
    const legend = svg.append("g").attr("transform", `translate(${margin.left},${margin.top + height + 55})`);
    [{label: "No recorded alcohol involvement", color: colors.blue}, {label: "Alcohol involved", color: colors.amber}].forEach((item, i) => {
      const g = legend.append("g").attr("transform", `translate(${i * 230},0)`);
      g.append("rect").attr("width", 12).attr("height", 12).attr("fill", item.color).attr("rx", 2);
      g.append("text").attr("class", "axis-label").attr("x", 18).attr("y", 10).text(item.label);
    });
    setText("#alcohol-detail", alcoholMode === "share" ? "Fatal share is the primary reading. Switch to counts to see the subgroup denominators without changing their identities." : "Counts show the denominator size; bars remain grouped by the same lighting and alcohol categories.");
  }

  function drawModel(step = 0) {
    const svg = svgRoot("#model-chart");
    if (!svg || !model.length) return;
    addTitle(svg, "Adjusted odds ratios from a local additive logistic refit");
    const margin = { top: 28, right: 34, bottom: 46, left: 150 };
    const width = 760 - margin.left - margin.right;
    const height = 350 - margin.top - margin.bottom;
    const x = d3.scaleLog().domain([.5, 2.1]).range([margin.left, margin.left + width]);
    const y = d3.scaleBand().domain(model.map(d => d.label)).range([margin.top, margin.top + height]).padding(.45);
    [.5, 1, 1.5, 2].forEach(tick => {
      svg.append("line").attr("class", tick === 1 ? "zero-line" : "grid-line").attr("x1", x(tick)).attr("x2", x(tick)).attr("y1", margin.top - 5).attr("y2", margin.top + height + 5);
      svg.append("text").attr("class", "axis-tick").attr("x", x(tick)).attr("y", margin.top + height + 28).attr("text-anchor", "middle").text(tick);
    });
    model.forEach(d => {
      const focus = d.label === "Alcohol involvement" || d.label === "Nighttime";
      const visible = step === 0 ? focus : true;
      svg.append("text").attr("class", "axis-label").attr("x", margin.left - 12).attr("y", y(d.label) + y.bandwidth() / 2 + 4).attr("text-anchor", "end").attr("fill", visible ? colors.navy : "#AAB3B8").text(d.label);
      svg.append("line").attr("x1", x(num(d.ci_lower))).attr("x2", x(num(d.ci_upper))).attr("y1", y(d.label) + y.bandwidth() / 2).attr("y2", y(d.label) + y.bandwidth() / 2).attr("stroke", visible ? colors.blue : "#BFC6C9").attr("stroke-width", 3).attr("opacity", visible ? 1 : .22);
      svg.append("circle").attr("cx", x(num(d.odds_ratio))).attr("cy", y(d.label) + y.bandwidth() / 2).attr("r", 5).attr("fill", visible ? colors.amber : "#BFC6C9").attr("opacity", visible ? 1 : .22);
    });
    const alcohol = model.find(d => d.label === "Alcohol involvement");
    setText("#model-detail", `Alcohol involvement: OR ${fmtOR(num(alcohol.odds_ratio))} · 95% CI ${fmtOR(num(alcohol.ci_lower))}–${fmtOR(num(alcohol.ci_upper))}. The reference line at 1 means no adjusted odds association.`);
  }

  function normFips(fips) { return String(fips).replace(/\.0$/, "").padStart(5, "0"); }
  function mapDataRow(fips) { const key = normFips(fips); return counties.find(d => normFips(d.fips) === key); }

  function updateMapDetail(fips) {
    const row = mapDataRow(fips);
    const node = $("#map-detail");
    if (!node) return;
    if (!row) { node.textContent = "Select a county to inspect its aggregated summary."; return; }
    node.innerHTML = `<strong>${row.county}</strong> · ${fmtInt(num(row.n))} eligible records · ${fmtPct2(num(row.fatal_share))} fatal share · ${fmtInt(num(row.fatal_n))} fatal records${row.small_sample === "true" ? " · small sample (<100)" : ""}`;
  }

  function drawMap(step = 0) {
    const container = $("#county-map");
    if (!container || !topology || !counties.length || !window.topojson) return;
    d3.select(container).selectAll("*").remove();
    const raw = topojson.feature(topology, topology.objects.counties);
    const ncFeatures = raw.features.filter(d => String(d.id).padStart(5, "0").startsWith("37"));
    const collection = { type: "FeatureCollection", features: ncFeatures };
    const svg = d3.select(container).append("svg").attr("viewBox", "0 0 720 500").attr("role", "img");
    addTitle(svg, mapMode === "count" ? "North Carolina county record counts" : "North Carolina county fatal shares");
    const projection = d3.geoAlbersUsa().fitSize([680, 450], collection);
    const path = d3.geoPath(projection);
    const maxValue = mapMode === "count" ? d3.max(counties, d => num(d.n)) : d3.max(counties, d => num(d.fatal_share));
    const color = mapMode === "count" ? d3.scaleSequential(d3.interpolateBlues).domain([0, maxValue]) : d3.scaleSequential(d3.interpolateYlOrBr).domain([.2, Math.max(.4, maxValue)]);
    svg.selectAll("path").data(ncFeatures).enter().append("path")
      .attr("d", path).attr("stroke", "#F7F5F0").attr("stroke-width", .8)
      .attr("fill", d => {
        const row = mapDataRow(normFips(d.id));
        if (!row || String(row.small_sample).toLowerCase() === "true") return colors.gray;
        return color(mapMode === "count" ? num(row.n) : num(row.fatal_share));
      })
      .attr("opacity", d => normFips(d.id) === selectedCounty ? 1 : .92)
      .attr("tabindex", 0)
      .append("title").text(d => {
        const row = mapDataRow(normFips(d.id));
        return row ? `${row.county}: ${fmtInt(num(row.n))} records, ${fmtPct2(num(row.fatal_share))} fatal share` : "County not matched";
      });
    svg.selectAll("path").on("click", (event, d) => {
      selectedCounty = normFips(d.id);
      const select = $("#county-select"); if (select) select.value = selectedCounty;
      updateMapDetail(selectedCounty); drawMap(step);
    }).on("keydown", (event, d) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectedCounty = normFips(d.id); updateMapDetail(selectedCounty); drawMap(step); } });
    setText("#map-title", mapMode === "count" ? "Eligible records" : "Fatal share");
    updateMapDetail(selectedCounty);
  }

  function populateControls() {
    const years = $("#year-select");
    annual.forEach(row => { const option = document.createElement("option"); option.value = row.year; option.textContent = row.year; years.appendChild(option); });
    years.value = annualYear;
    years.addEventListener("change", () => { annualYear = +years.value; drawAnnual(Number($("[data-story=annual]")?.dataset.step || 0)); });
    const countySelect = $("#county-select");
    counties.slice().sort((a, b) => a.county.localeCompare(b.county)).forEach(row => { const option = document.createElement("option"); option.value = row.fips; option.textContent = row.county; countySelect.appendChild(option); });
    countySelect.addEventListener("change", () => { selectedCounty = countySelect.value; updateMapDetail(selectedCounty); drawMap(Number($("[data-story=map]")?.dataset.step || 0)); });
    $$('[data-map-mode]').forEach(button => button.addEventListener("click", () => { mapMode = button.dataset.mapMode; $$('[data-map-mode]').forEach(b => b.classList.toggle("is-active", b === button)); drawMap(Number($("[data-story=map]")?.dataset.step || 0)); }));
    $$('[data-alcohol-mode]').forEach(button => button.addEventListener("click", () => { alcoholMode = button.dataset.alcoholMode; $$('[data-alcohol-mode]').forEach(b => b.classList.toggle("is-active", b === button)); drawAlcohol(Number($("[data-story=alcohol]")?.dataset.step || 0)); }));
  }

  function renderStory(story, step) {
    if (story === "annual") drawAnnual(step);
    if (story === "map") { if (step === 0) mapMode = "count"; else mapMode = "share"; $$('[data-map-mode]').forEach(b => b.classList.toggle("is-active", b.dataset.mapMode === mapMode)); drawMap(step); }
    if (story === "lighting") drawLighting(step);
    if (story === "alcohol") drawAlcohol(step);
    if (story === "model") drawModel(step);
  }

  function setupScroll() {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const step = entry.target;
        const scrolly = step.closest(".scrolly");
        if (!scrolly) return;
        const stepNumber = Number(step.dataset.step || 0);
        scrolly.dataset.step = stepNumber;
        scrolly.querySelectorAll(".step").forEach(node => node.classList.toggle("is-active", node === step));
        renderStory(scrolly.dataset.story, stepNumber);
      });
    }, { rootMargin: "-42% 0px -42% 0px", threshold: 0 });
    $$(".step").forEach(step => observer.observe(step));
    $$(".scrolly").forEach(scrolly => { const first = scrolly.querySelector(".step"); if (first) first.classList.add("is-active"); });
  }

  async function init() {
    const files = await Promise.all([
      d3.json("data/derived/overview.json"),
      d3.csv("data/derived/annual_summary.csv"),
      d3.csv("data/derived/lighting_summary.csv"),
      d3.csv("data/derived/alcohol_lighting_summary.csv"),
      d3.csv("data/derived/county_summary.csv"),
      d3.csv("data/derived/model_summary.csv"),
      d3.json("assets/maps/counties-10m.json")
    ]);
    const overview = files[0]; annual = files[1]; lighting = files[2]; alcoholLighting = files[3]; counties = files[4]; model = files[5]; topology = files[6];
    document.documentElement.classList.add("js-enabled");
    hydrateNarrative(overview);
    populateControls();
    drawAnnual(0); drawLighting(0); drawAlcohol(0); drawModel(0); drawMap(0);
    setupScroll();
    window.addEventListener("resize", () => { drawAnnual(Number($("[data-story=annual]")?.dataset.step || 0)); drawLighting(Number($("[data-story=lighting]")?.dataset.step || 0)); drawAlcohol(Number($("[data-story=alcohol]")?.dataset.step || 0)); drawModel(Number($("[data-story=model]")?.dataset.step || 0)); drawMap(Number($("[data-story=map]")?.dataset.step || 0)); });
  }

  init().catch(error => {
    document.body.classList.add("js-error");
    const notice = document.createElement("p");
    notice.className = "noscript-notice";
    notice.textContent = "Interactive data assets could not load. The static audit figures and method notes remain available below.";
    document.body.prepend(notice);
    // Keep the error visible in development without throwing a console error.
    console.warn("Story assets unavailable", error.message);
  });
})();
