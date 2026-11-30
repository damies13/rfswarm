$(document).ready(function() {
	var chartDom = document.getElementById('plan-chart');
	if (!chartDom || !window.echarts) return;

	// Prevent duplicate initialization if i18next emits 'loaded' multiple times
	if (echarts.getInstanceByDom(chartDom)) return;

	var planChart = echarts.init(chartDom);

	// 1. Parse "HH:MM:SS" (or raw seconds) into total seconds
	function parseDurationToSeconds(timeStr) {
		if (!timeStr) return 0;
		var parts = String(timeStr).trim().split(':').map(Number);
		if (parts.some(isNaN)) return 0;

		if (parts.length === 3) return (parts[0] * 3600) + (parts[1] * 60) + parts[2];
		if (parts.length === 2) return (parts[0] * 60) + parts[1];
		return parts[0] || 0;
	}

	// 2. Format seconds back to "HH:MM:SS" for axis ticks & hover tooltips
	function formatSecondsToHMS(totalSec) {
		totalSec = Math.max(0, Math.round(totalSec));
		var h = Math.floor(totalSec / 3600);
		var m = Math.floor((totalSec % 3600) / 60);
		var s = totalSec % 60;
		return [h, m, s].map(function(v) { return v < 10 ? '0' + v : String(v); }).join(':');
	}

	// 3. Read theme colors dynamically from active jQuery UI stylesheet
	function getThemeColors() {
		var $probeContent = $('<div class="ui-widget-content" style="display:none;"></div>').appendTo('body');
		var $probeHeader  = $('<div class="ui-widget-header" style="display:none;"></div>').appendTo('body');

		var bgColor     = $probeContent.css('background-color');
		var textColor   = $probeContent.css('color');
		var borderColor = $probeHeader.css('border-top-color') || $probeContent.css('border-top-color');

		$probeContent.remove();
		$probeHeader.remove();

		return {
			background: bgColor,
			text: textColor,
			gridLine: borderColor,
			totalLine: textColor // Black in light themes, light/white in dark themes
		};
	}

	// 4. Evaluate a single row's active robots at timestamp t
	function getRowRobotsAtTime(r, t) {
		if (t <= r.tStart || t >= r.tEnd) {
			return 0;
		} else if (t < r.tPeak) {
			return r.robots * ((t - r.tStart) / (r.tPeak - r.tStart));
		} else if (t <= r.tRampDown) {
			return r.robots;
		} else {
			return r.robots * ((r.tEnd - t) / (r.tEnd - r.tRampDown));
		}
	}

	// 5. Build individual colored series + Total series (dotted whenever a segment ramps down, solid otherwise)
	function buildAllSeries(themeColors) {
		var rows = [];
		var timePoints = new Set();
		timePoints.add(0);

		$('#plan-rows-container .plan-row').each(function(idx) {
			var $row = $(this);
			if ($row.attr('data-enabled') === 'false') return;

			var robots = parseInt($row.find('.plan-robots').val(), 10) || 0;
			var delay  = parseDurationToSeconds($row.find('.plan-delay').val());
			var rampUp = parseDurationToSeconds($row.find('.plan-rampup').val());
			var run    = parseDurationToSeconds($row.find('.plan-run').val());

			if (robots <= 0) return;

			var $indexEl = $row.find('.plan-index');
			var rowLabel = $.trim($indexEl.text()) || String(idx + 1);
			var rowColor = $indexEl.css('background-color');
			if (!rowColor || rowColor === 'rgba(0, 0, 0, 0)' || rowColor === 'transparent') {
				rowColor = themeColors.totalLine;
			}

			var selectedTest = $.trim($row.find('.plan-test').val());
			var testName = selectedTest ? (rowLabel + ' ' + selectedTest) : ('Row ' + rowLabel);

			var tStart    = delay;
			var tPeak     = delay + rampUp;
			var tRampDown = delay + rampUp + run;
			var tEnd      = delay + rampUp + run + rampUp;

			rows.push({
				label: testName,
				color: rowColor,
				robots: robots,
				tStart: tStart,
				tPeak: tPeak,
				tRampDown: tRampDown,
				tEnd: tEnd
			});

			timePoints.add(tStart);
			timePoints.add(tPeak);
			timePoints.add(tRampDown);
			timePoints.add(tEnd);
		});

		var sortedTimes = Array.from(timePoints).sort(function(a, b) { return a - b; });
		if (sortedTimes.length === 1) {
			sortedTimes.push(60);
		}

		var allSeries = [];

		// Splits any point series segment-by-segment: downward slopes -> dotted, flat/upward slopes -> solid
		function pushSlopeSplitSeries(name, color, width, zIndex, points) {
			var solidPoints = [];
			var dottedPoints = [];

			if (points.length === 1) {
				solidPoints.push(points.at(0));
			}

			for (var i = 1; i < points.length; i++) {
				var prevPt = points.at(i - 1);
				var currPt = points.at(i);
				var prevT = prevPt.at(0);
				var prevVal = prevPt.at(1);
				var currT = currPt.at(0);
				var currVal = currPt.at(1);

				var isRampingDown = currVal < prevVal;

				if (isRampingDown) {
					// Add segment to dotted series
					var lastDotted = dottedPoints.at(-1);
					if (!lastDotted || lastDotted.at(0) !== prevT || lastDotted.at(1) === null) {
						dottedPoints.push([prevT, prevVal]);
					}
					dottedPoints.push([currT, currVal]);

					// Break solid series so it doesn't bridge across the dotted ramp-down
					var lastSolid = solidPoints.at(-1);
					if (!lastSolid || lastSolid.at(1) !== null) {
						solidPoints.push([currT, null]);
					}
				} else {
					// Add segment to solid series (ramping up or holding steady)
					var lastSolidPt = solidPoints.at(-1);
					if (!lastSolidPt || lastSolidPt.at(0) !== prevT || lastSolidPt.at(1) === null) {
						solidPoints.push([prevT, prevVal]);
					}
					solidPoints.push([currT, currVal]);

					// Break dotted series so it doesn't bridge across a solid ramp-up/hold
					var lastDottedPt = dottedPoints.at(-1);
					if (!lastDottedPt || lastDottedPt.at(1) !== null) {
						dottedPoints.push([currT, null]);
					}
				}
			}

			allSeries.push({
				name: name,
				type: 'line',
				symbol: 'circle',
				symbolSize: zIndex === 3 ? 6 : 5,
				showSymbol: true,
				itemStyle: { color: color },
				lineStyle: { color: color, width: width, type: 'solid' },
				z: zIndex,
				data: solidPoints
			});

			allSeries.push({
				name: name,
				type: 'line',
				symbol: 'circle',
				symbolSize: zIndex === 3 ? 6 : 5,
				showSymbol: true,
				itemStyle: { color: color },
				lineStyle: { color: color, width: width, type: 'dashed' },
				z: zIndex,
				data: dottedPoints
			});
		}

		// Build solid/dotted series for each enabled row
		rows.forEach(function(r) {
			var rowPoints = sortedTimes.map(function(t) {
				var val = Math.round(getRowRobotsAtTime(r, t) * 100) / 100;
				return [t, val];
			});
			pushSlopeSplitSeries(r.label, r.color, 1.8, 2, rowPoints);
		});

		// Build solid/dotted series for the Total line (drawn on top with z: 3)
		var totalPoints = sortedTimes.map(function(t) {
			var sum = 0;
			rows.forEach(function(r) {
				sum += getRowRobotsAtTime(r, t);
			});
			return [t, Math.round(sum * 100) / 100];
		});

		pushSlopeSplitSeries('Total', themeColors.totalLine, 2.2, 3, totalPoints);

		return {
			series: allSeries,
			maxTime: sortedTimes.at(-1)
		};
	}

	// 6. Render / Update the chart
	function updatePlanGraph() {
		var colors = getThemeColors();
		var built = buildAllSeries(colors);

		planChart.setOption({
			backgroundColor: colors.background,
			animationDuration: 150,
			tooltip: {
				trigger: 'axis',
				backgroundColor: colors.background,
				borderColor: colors.gridLine,
				textStyle: { color: colors.text },
				formatter: function(params) {
					if (!params || !params.length) return '';

					var seen = {};
					var rowLines = [];
					var totalLine = '';

					params.forEach(function(p) {
						var val = p.value.at(1);
						if (val === null || val === undefined || seen[p.seriesName]) return;
						seen[p.seriesName] = true;

						var entry = p.marker + ' ' + p.seriesName + ': <b>' + val + '</b>';
						if (p.seriesName === 'Total') {
							totalLine = entry;
						} else {
							rowLines.push(entry);
						}
					});

					var output = ['<b>' + formatSecondsToHMS(params.at(0).value.at(0)) + '</b>'];
					if (totalLine) output.push(totalLine);
					return output.concat(rowLines).join('<br/>');
				}
			},
			grid: {
				left: 50,
				right: 25,
				top: 20,
				bottom: 55,
				show: true,
				borderColor: colors.text
			},
			xAxis: {
				type: 'value',
				min: 0,
				max: built.maxTime,
				axisLine: { lineStyle: { color: colors.text } },
				axisTick: { lineStyle: { color: colors.text } },
				splitLine: { show: true, lineStyle: { color: colors.gridLine, opacity: 0.5 } },
				axisLabel: {
					color: colors.text,
					rotate: 35,
					formatter: function(val) {
						return formatSecondsToHMS(val);
					}
				}
			},
			yAxis: {
				type: 'value',
				min: 0,
				minInterval: 1,
				// Keeps the exact 5% headroom gap above your peak Total (e.g. 40 -> 42)
				max: function(value) {
					if (value.max <= 0) return 1;
					return value.max + Math.max(1, value.max * 0.05);
				},
				axisLine: { lineStyle: { color: colors.text } },
				axisTick: { lineStyle: { color: colors.text } },
				splitLine: { show: true, lineStyle: { color: colors.gridLine, opacity: 0.5 } },
				axisLabel: {
					color: colors.text,
					showMaxLabel: false, // Hides the top boundary label (e.g., 42) while keeping 40 visible
					formatter: function(val) {
						return Number.isInteger(val) ? val : '';
					}
				}
			},
			series: built.series
		}, true);
	}

	function randhex() {
		return Math.floor(Math.random() * 16).toString(16);
	}

	function randRGBval() {
		return randhex() + "" + randhex();
	}

	function addPlanRow() {

		// colour:#59cf85 index.html line 130 > injectedScript:258:11		light
		// colour:#71b047 index.html line 130 > injectedScript:258:11		light
		// colour:#40014e index.html line 130 > injectedScript:258:11		dark
		// colour:#af 1a d6	islight:1

		var index = $('.plan-row').length + 1;

		var r = randRGBval();
		var g = randRGBval();
		var b = randRGBval();

		// islight = 0
		// if (parseInt(r, 16) < 128) { islight += 1; }
		// if (parseInt(g, 16) < 128) { islight += 1; }
		// if (parseInt(b, 16) < 128) { islight += 1; }

		// fontcolour = "#000";
		// if (islight > 1 ) { fontcolour = "#fff"; }

		var darkness = 0;
		darkness += parseInt(r, 16) / 64;
		darkness += parseInt(g, 16) / 64;
		darkness += parseInt(b, 16) / 64;

		fontcolour = "#000";
		if (darkness < 6 ) { fontcolour = "#fff"; }

		var colour = "#" + r + g + b;
		// console.log("colour:"+colour + "	islight:"+islight);
		console.log("colour:"+colour + "	darkness:"+darkness);

		// <div class="plan-row" data-enabled="true">
		// 	<span class="plan-index" style="background-color: #800000; color: #fff;">2</span>
		// 	<input type="text" class="plan-robots" value="10" min="0">
		// 	<input type="text" class="plan-delay textinput ui-widget ui-widget-content ui-corner-all" value="00:00:00">		
		// 	<input type="text" class="plan-rampup textinput ui-widget ui-widget-content ui-corner-all" value="00:30:00">
		// 	<input type="text" class="plan-run textinput ui-widget ui-widget-content ui-corner-all" value="02:00:00">
		// 	<div class="input-fileselector">
		// 		<input type="text" class="plan-file ui-widget-content ui-corner-left" value="/path/to/robotfile" disabled/>
		// 		<button type="button" class="ui-button ui-widget ui-corner-right plan-file-browse">...</button>
		// 	</div>
		// 	<select class="plan-test">
		// 		<option disabled="" hidden="true"></option>
		// 		<option value="Test Name A" selected>Test Name A</option>
		// 		<option value="Test Name B" >Test Name B</option>
		// 		<option value="Test Name C" >Test Name C</option>
		// 		<option value="Test Name D" >Test Name D</option>
		// 	</select>
		// 	<button type="button" class="ui-button ui-widget ui-corner-right plan-settings" >settings</button>
		// 	<button type="button" class="ui-button ui-widget ui-corner-right plan-copy">copy</button>
		// 	<button type="button" class="ui-button ui-widget ui-corner-right plan-remove" >remove</button>
		// </div>

		const newRow = $("<div>", { class: "plan-row divrow", "data-enabled": "true" }).append(
			$("<span>", { class:"plan-index", style:"background-color: "+colour+"; color: "+fontcolour+";" , text: index }),
			$("<span>",).append(
				$("<input>", { type:"text", class:"plan-robots", value:"10", min:"0" })
			),
			$("<span>",).append(
				$("<input>", { type:"text", class:"plan-delay textinput ui-widget ui-widget-content ui-corner-all", value:"00:00:00" }),
			),
			$("<span>",).append(
				$("<input>", { type:"text", class:"plan-rampup textinput ui-widget ui-widget-content ui-corner-all", value:"00:30:00" }),
			),
			$("<span>",).append(
				$("<input>", { type:"text", class:"plan-run textinput ui-widget ui-widget-content ui-corner-all", value:"02:00:00" }),
			),
			$("<span>", {class: "col-auto-width"}).append(
				$("<div>", { class:"input-fileselector" }).append(
					$("<input>", { type:"text", class:"plan-file ui-widget-content ui-corner-left", value:"/path/to/robotfile", disabled: "" }),
					$("<button>", { type: "button", class: "ui-button ui-widget ui-corner-right plan-file-browse", text: "..." })
				)
			),
			$("<span>",{class: "col-auto-width"}).append(
				$("<select>", { class:"plan-test" }).append(
					$("<option>", { disabled:"", hidden:"true" }),
					$("<option>", { value:"Test Name A", selected: "", text: "Test Name A" }),
					$("<option>", { value:"Test Name B", text: "Test Name B" }),
					$("<option>", { value:"Test Name C", text: "Test Name Test Name Test Name Test Name Test Name C" }),
					$("<option>", { value:"Test Name D", text: "Test Name D" })
				),
			),
			$("<span>",).append(
				$("<button>", { type: "button", class: "ui-button ui-widget ui-corner-right plan-settings", text: "settings", "data-i18n":"[title]tabs.plan.settings;[aria-label]tabs.plan.settings" })
			),
			$("<span>",).append(
				$("<button>", { type: "button", class: "ui-button ui-widget ui-corner-right plan-copy", text: "copy", "data-i18n":"[title]tabs.plan.copy;[aria-label]tabs.plan.copy" })
			),
			$("<span>",).append(
				$("<button>", { type: "button", class: "ui-button ui-widget ui-corner-right plan-remove", text: "remove", "data-i18n":"[title]tabs.plan.remove;[aria-label]tabs.plan.remove" })
			)
			
		);

		$("#plan-rows-container").append(newRow);


		// Apply jqueryui stlying to elements

		$( "#tab-plan .plan-robots" ).spinner({
			min: 1,
			step: 1,
			start: 10,
			spin: function(event, ui) {
				// Fires during arrow click or mouse wheel scroll.
				// Note: 'ui.value' holds the NEW value; $(this).val() still holds the OLD value here!
				$(this).val(ui.value); 
				updatePlanGraph();
			},
			stop: function(event, ui) {
				// Fires after spinning stops or when typing manually and blurring/pressing Enter
				updatePlanGraph();
			}
		});

		$( "#tab-plan .plan-settings" ).button({ "icon": "ui-icon-rfs-settings", "showLabel": false });
		$( "#tab-plan .plan-copy" ).button({ "icon": "ui-icon-rfs-copy", "showLabel": false }).off("click").on("click", duplicatePlanRow);
		$( "#tab-plan .plan-remove" ).button({ "icon": "ui-icon-rfs-delete", "showLabel": false }).off("click").on("click", handlePlanRemoveRow);

		$( "#tab-plan .plan-test" ).selectmenu();
		// $( "#tab-plan .plan-row" ).controlgroup();

		$( "#tab-plan .plan-settings" ).button().off("click").on( "click", function() { 
			var $row = $(this).closest(".plan-row");
			var rowIndex = $.trim($row.find(".plan-index").text());
			var dialogTitle = i18next.t("dialogues.testrowsettings.name", { index: rowIndex });
			$("#dialogue-testrowsettings").attr("index", rowIndex);
			$("#dialogue-testrowsettings")
				.data("targetRow", $row)
				.dialog("option", "title", dialogTitle)
				.dialog("open");
		});

		// update graph

		updatePlanGraph();
		$('.plan-row').localize();
	}

	function duplicatePlanRow() {
		var $sourceRow = $(this).closest(".plan-row");

		// 1. Capture all field values from the row being copied
		var robotsVal   = $sourceRow.find(".plan-robots").val();
		var delayVal    = $sourceRow.find(".plan-delay").val();
		var rampupVal   = $sourceRow.find(".plan-rampup").val();
		var runVal      = $sourceRow.find(".plan-run").val();
		var fileVal     = $sourceRow.find(".plan-file").val();
		var testVal     = $sourceRow.find(".plan-test").val();
		var enabledAttr = $sourceRow.attr("data-enabled");

		// Capture the <option> list too in case the source row loaded tests from a custom .robot file
		var $sourceOptions = $sourceRow.find(".plan-test option").clone();

		// 2. Create a fresh row with a new unique color and properly initialized jQuery UI widgets
		addPlanRow();

		// 3. Grab the newly appended row and apply the copied values
		var $newRow = $("#plan-rows-container .plan-row").last();
		$newRow.attr("data-enabled", enabledAttr);
		$newRow.find(".plan-robots").spinner("value", robotsVal);
		$newRow.find(".plan-delay").val(delayVal);
		$newRow.find(".plan-rampup").val(rampupVal);
		$newRow.find(".plan-run").val(runVal);
		$newRow.find(".plan-file").val(fileVal);

		// Restore options and selected test, then refresh jQuery UI's selectmenu widget
		var $newSelect = $newRow.find(".plan-test");
		$newSelect.empty().append($sourceOptions).val(testVal);
		$newSelect.selectmenu("refresh");

		// 4. Redraw the graph with the copied row's schedule
		updatePlanGraph();
	}


	function handlePlanRemoveRow() {
		// 'this' is the specific .remove-btn that was clicked
		// .closest(".row") walks up the DOM to find its wrapping row
		$(this).closest(".plan-row").remove();
		updateRowIndexes();
		updatePlanGraph();
	}

	function updateRowIndexes() {
		$("#plan-rows-container .plan-row .plan-index").each(function(index) {
			// 'index' is 0-based (0, 1, 2...), so add 1 for human-readable numbering
			console.log('index:' + (index +1))
			$(this).text(index + 1);
		});
	}

	// Listen for edits in any Plan row
	$('#plan-rows-container').on('input change', '.plan-robots, .plan-delay, .plan-rampup, .plan-run', updatePlanGraph);

	// Resize cleanly on window resize or tab switch
	$(window).on('resize', function() {
		if ($('#tab-plan').is(':visible')) planChart.resize();
	});

	$(document).on('tabsactivate', function(event, ui) {
		if (ui.newPanel.is('#tab-plan')) {
			planChart.resize();
			updatePlanGraph();
		}
	});

	window.refreshPlanGraph = updatePlanGraph;


	$( "#tab-plan #plan-add" ).button({ "icon": "ui-icon-rfs-add", "showLabel": false });
	$( "#tab-plan #plan-add" ).on("click", addPlanRow);

	$("#plan-rows-container").on("selectmenuchange", ".plan-test", function(event, ui) {
		updatePlanGraph();
	});



	addPlanRow();

	// Initial draw
	updatePlanGraph();


});
