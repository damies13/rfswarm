
$( function() {

    const $dialog = $( "#dialogue-schedulestart" );

    $dialog.dialog({
		autoOpen: false,
		// show: {
		// 	effect: "blind",
		// 	duration: 1000
		// },
		// hide: {
		// 	effect: "explode",
		// 	duration: 1000
		// }
	});

    $("#btn-schedulestart-ok, #btn-schedulestart-cancel").button();

	// Save button click handler
	$("#btn-schedulestart-ok").on("click", function() {
		$dialog.dialog("close");
	});

	// Cancel button click handler
	$("#btn-schedulestart-cancel").on("click", function() {
		$dialog.dialog("close");
	});


} );