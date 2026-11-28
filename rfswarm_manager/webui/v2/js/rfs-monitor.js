$(document).ready(function() {


	function addMonitorRow() {


		var index = $('.monitor-row').length + 1;



		const newRow = $("<div>", { class: "monitor-row divrow", "data-enabled": "true" }).append(
			$("<span>", { class:"monitor-index", text: index }),
			// $("<span>",).append(
			// 	$("<input>", { type:"text", class:"monitor-robots", value:"10", min:"0" })
			// ),
			// $("<span>",).append(
			// 	$("<input>", { type:"text", class:"monitor-delay textinput ui-widget ui-widget-content ui-corner-all", value:"00:00:00" }),
			// ),
			// $("<span>",).append(
			// 	$("<input>", { type:"text", class:"monitor-rampup textinput ui-widget ui-widget-content ui-corner-all", value:"00:30:00" }),
			// ),
			// $("<span>",).append(
			// 	$("<input>", { type:"text", class:"monitor-run textinput ui-widget ui-widget-content ui-corner-all", value:"02:00:00" }),
			// ),
			$("<span>", {class: "col-auto-width"}).append(
				$("<div>", { class:"input-fileselector" }).append(
					$("<input>", { type:"text", class:"monitor-file ui-widget-content ui-corner-left", value:"/path/to/robotfile", disabled: "" }),
					$("<button>", { type: "button", class: "ui-button ui-widget ui-corner-right monitor-file-browse", text: "..." })
				)
			),
			$("<span>",{class: "col-auto-width"}).append(
				$("<select>", { class:"monitor-test" }).append(
					$("<option>", { disabled:"", hidden:"true" }),
					$("<option>", { value:"Test Name A", selected: "", text: "Test Name A" }),
					$("<option>", { value:"Test Name B", text: "Test Name B" }),
					$("<option>", { value:"Test Name C", text: "Test Name Test Name Test Name Test Name Test Name C" }),
					$("<option>", { value:"Test Name D", text: "Test Name D" })
				),
			),
			$("<span>",).append(
				$("<button>", { type: "button", class: "ui-button ui-widget ui-corner-right monitor-settings", text: "settings", "data-i18n":"[title]tabs.monitor.settings;[aria-label]tabs.monitor.settings" })
			),
			$("<span>",).append(
				$("<button>", { type: "button", class: "ui-button ui-widget ui-corner-right monitor-copy", text: "copy", "data-i18n":"[title]tabs.monitor.copy;[aria-label]tabs.monitor.copy" })
			),
			$("<span>",).append(
				$("<button>", { type: "button", class: "ui-button ui-widget ui-corner-right monitor-remove", text: "remove", "data-i18n":"[title]tabs.monitor.remove;[aria-label]tabs.monitor.remove" })
			)
			
		);

		$("#monitor-rows-container").append(newRow);


		// Apply jqueryui stlying to elements

		$( "#tab-monitor .monitor-robots" ).spinner({
			min: 1,
			step: 1,
			start: 10,
			spin: function(event, ui) {
				// Fires during arrow click or mouse wheel scroll.
				// Note: 'ui.value' holds the NEW value; $(this).val() still holds the OLD value here!
				$(this).val(ui.value); 
				updateMonitorGraph();
			},
			stop: function(event, ui) {
				// Fires after spinning stops or when typing manually and blurring/pressing Enter
				updateMonitorGraph();
			}
		});

		$( "#tab-monitor .monitor-settings" ).button({ "icon": "ui-icon-rfs-settings", "showLabel": false });
		$( "#tab-monitor .monitor-copy" ).button({ "icon": "ui-icon-rfs-copy", "showLabel": false });
		$( "#tab-monitor .monitor-remove" ).button({ "icon": "ui-icon-rfs-delete", "showLabel": false }).off("click").on("click", handleMonitorRemoveRow);

		$( "#tab-monitor .monitor-test" ).selectmenu();
		// $( "#tab-monitor .monitor-row" ).controlgroup();

		$('.monitor-row').localize();
	}

	function handleMonitorRemoveRow() {
		// 'this' is the specific .remove-btn that was clicked
		// .closest(".row") walks up the DOM to find its wrapping row
		$(this).closest(".monitor-row").remove();
		updateRowIndexes();
	}

	function updateRowIndexes() {
		$("#monitor-rows-container .monitor-row .monitor-index").each(function(index) {
			// 'index' is 0-based (0, 1, 2...), so add 1 for human-readable numbering
			console.log('index:' + (index +1))
			$(this).text(index + 1);
		});
	}

	// $(document).on('tabsactivate', function(event, ui) {
	// 	if (ui.newPanel.is('#tab-monitor')) { }
	// });



	$( "#tab-monitor #monitor-add" ).button({ "icon": "ui-icon-rfs-add", "showLabel": false });
	$( "#tab-monitor #monitor-add" ).on("click", addMonitorRow);

	$("#monitor-rows-container").on("selectmenuchange", ".monitor-test", function(event, ui) {
		updateMonitorGraph();
	});



	// by default the are no monitoring rows
	// addMonitorRow();



});
