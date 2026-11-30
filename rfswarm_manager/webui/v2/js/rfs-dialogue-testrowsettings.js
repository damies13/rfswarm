$(function() {
    const $dialog = $("#dialogue-testrowsettings");

    $dialog.dialog({
        autoOpen: false,
	    width: "auto",
    	height: "auto",
        close: function() {
        }
    });

	function handleFilterRemoveRow() {
		// 'this' is the specific .remove-btn that was clicked
		// .closest(".row") walks up the DOM to find its wrapping row
		$(this).closest(".filter-row").remove();
	}

	function addFilterRow() {

		// colour:#59cf85 index.html line 130 > injectedScript:258:11		light
		// colour:#71b047 index.html line 130 > injectedScript:258:11		light
		// colour:#40014e index.html line 130 > injectedScript:258:11		dark
		// colour:#af 1a d6	islight:1

		var index = $('.filter-row').length + 1;

		const newRow = $("<div>", { index: index, class: "filter-row divrow", "data-enabled": "true" }).append(
			$("<span>",{class: "col-auto-width"}).append(
				$("<select>", { class:"filter-rule" }).append(
					$("<option>", { disabled:"", hidden:"true" }),
					$("<option>", { value:"require", text: "reqre", "data-i18n": "dialogues.testrowsettings.tabs.agentfilter.filterreq" }),
					$("<option>", { value:"exclude", text: "exclde", "data-i18n": "dialogues.testrowsettings.tabs.agentfilter.filterexc" }),
				),
			),
			$("<span>",{class: "col-auto-width"}).append(
				$("<select>", { class:"filter-option" }).append(
					$("<option>", { disabled:"", hidden:"true" }),
					$("<option>", { value:"osPlatform",  text: "OS: Platform" }),
					$("<option>", { value:"osRelease",  text: "OS: Release" }),
					$("<option>", { value:"osSystem",  text: "OS: System" }),
					$("<option>", { value:"osVersion",  text: "OS: Version" }),
					$("<option>", { value:"osVersionMajor",  text: "OS: Version: Major" }),
					$("<option>", { value:"osVersionMinor",  text: "OS: Version: Minor" }),
					$("<option>", { value:"rfswarmagnetversion", text: "RFSwarmAgent: Version: 2.0.0" }),
					$("<option>", { value:"robotframework",  text: "RobotFramework" }),
					$("<option>", { value:"robotframeworkLibrarydatabaselibrary",  text: "RobotFramework: Library: databaselibrary" }),
					$("<option>", { value:"robotframeworkLibrarydatabaselibrary250",  text: "RobotFramework: Library: databaselibrary: 2.5.0" }),
					$("<option>", { value:"robotframeworkLibraryrequests",  text: "RobotFramework: Library: requests" }),
					$("<option>", { value:"robotframeworkLibraryrequests097", text: "RobotFramework: Library: requests: 0.9.7" }),
				),
			),
			$("<span>",).append(
				$("<button>", { type: "button", class: "ui-button ui-widget ui-corner-right filter-remove", text: "remove", "data-i18n":"[title]dialogues.testrowsettings.tabs.agentfilter.remove;[aria-label]dialogues.testrowsettings.tabs.agentfilter.remove" })
			)
		);

		$("#filter-rows-container").append(newRow);

		$('.filter-row').localize();

		$( "#dialogue-testrowsettings .filter-rule" ).selectmenu();
		$( "#dialogue-testrowsettings .filter-option" ).selectmenu();
		$( "#dialogue-testrowsettings .filter-remove" ).button({ "icon": "ui-icon-rfs-delete", "showLabel": false }).off("click").on("click", handleFilterRemoveRow);

	}




	// test row settings

    $( "#dialogue-testrowsettings input[type='checkbox']" ).checkboxradio({
		icon: false
    });	

    $( "#dialogue-testrowsettings input[type='checkbox'].showcheck" ).checkboxradio({
		icon: true
    });	

	$( "#dialogue-testrowsettings input[type='radio']" ).checkboxradio({
		// icon: false
    });	
	
	$( "#dialogue-testrowsettings #tstrow-namemodeopt" ).selectmenu();
	
	$( ".controlgroup" ).controlgroup()



	$( "#dialogue-testrowsettings #filter-add" ).button({ "icon": "ui-icon-rfs-add", "showLabel": false });
	$( "#dialogue-testrowsettings #filter-add" ).on("click", addFilterRow);



    // Apply jQuery UI theming to your HTML buttons
    $("#btn-testrowsettings-ok, #btn-testrowsettings-cancel").button();

    // Save button click handler
    $("#btn-testrowsettings-ok").on("click", function() {


        $dialog.dialog("close");

    });

    // Cancel button click handler
    $("#btn-testrowsettings-cancel").on("click", function() {
        $dialog.dialog("close");
    });

    const tabtestdefaults = 0;
    const savedTab = localStorage.getItem('testrowsettings-active-tab');
    const initialTab = savedTab !== null ? parseInt(savedTab, 10) : tabtestdefaults;

    $("#testrowsettings-tabs").tabs({
        active: initialTab,
        activate: function(event, ui) {
            localStorage.setItem('testrowsettings-active-tab', ui.newTab.index());
        }
    });
});
