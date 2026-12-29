' Repboard for Roku. The phone builds the workout, and this screen shows it and keeps the clock.
sub Main(args as dynamic)
    screen = CreateObject("roSGScreen")
    port = CreateObject("roMessagePort")
    screen.setMessagePort(port)
    ' Opening the channel again from the phone while it runs must not restart the class.
    input = CreateObject("roInput")
    if input <> invalid then input.setMessagePort(port)
    scene = screen.CreateScene("MainScene")
    screen.show()
    scene.signalBeacon("AppLaunchComplete")
    scene.observeField("leave", port)
    while true
        msg = wait(0, port)
        kind = type(msg)
        if kind = "roSGScreenEvent"
            if msg.isScreenClosed() then return
        else if kind = "roSGNodeEvent"
            if msg.getField() = "leave" then return
        end if
    end while
end sub
