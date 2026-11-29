$(function() {
    const $dialog = $("#dialogue-testrowsettings");

    $dialog.dialog({
        autoOpen: false,
	    width: "auto",
    	height: "auto",
        close: function() {
        }
    });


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
