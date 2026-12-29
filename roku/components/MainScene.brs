sub init()
    m.ids = ["bg", "lobby", "show", "l2", "l3", "art", "block", "line2", "togo", "togo2", "state", "name", "goal", "setline", "dots", "clock", "tback", "tbar", "reps", "ring", "ringn", "repside", "rephead", "phase", "rback", "rbar", "repnote", "cues", "panel", "coach", "wait", "nextup", "beats", "map", "past", "pin", "pausedl", "ask", "tick"]
    m.ui = {}
    for each id in m.ids
        m.ui[id] = m.top.findNode(id)
    end for
    m.sounds = {}
    for each id in ["buzzer", "beep", "go", "half", "reps", "finish", "low", "high"]
        m.sounds[id] = m.top.findNode("s_" + id)
    end for
    info = CreateObject("roDeviceInfo")
    m.ui.l2.text = "On your phone, tap TV and choose " + info.getFriendlyName() + ". Then start a workout and it plays here."
    m.ui.l3.text = "The phone app for Android and the Windows and Linux apps can find this Roku. Both need to be on the same Wi-Fi."
    ' Models with 512 MB get smaller and fewer pictures, and draw less often. The rest is the same.
    m.lite = isSmall(info.getModel())
    if m.lite then m.ui.tick.duration = 0.066
    ' Every step of the ring is loaded once. Changing one picture's address makes slow models blink.
    m.rings = []
    for k = 0 to 36
        p = m.ui.ring.createChild("Poster")
        p.width = 140
        p.height = 140
        p.visible = false
        p.uri = "pkg:/images/ring_" + k.toStr() + ".png"
        m.rings.push(p)
    end for
    m.ringAt = 0
    m.w = invalid
    m.pics = {}
    m.shown = ""
    ' How many moves ahead to keep pictures for. A memory warning lowers it.
    m.keep = 999
    m.asked = ""
    m.clock = CreateObject("roTimespan")
    m.since = CreateObject("roTimespan")
    m.ui.tick.observeField("fire", "onTick")
    m.link = CreateObject("roSGNode", "LinkTask")
    m.link.observeField("msg", "onMsg")
    m.link.observeField("tight", "onTight")
    m.link.control = "RUN"
    m.top.setFocus(true)
end sub

' ---- Messages from the phone ----
sub onMsg(event as object)
    j = event.getData()
    if j = invalid then return
    if j.t = "load"
        load(j)
    else if j.t = "hello"
        status()
        m.asked = ""
        ask()
    else if j.t = "img"
        picture(j)
    else if j.t = "pulse"
        pulse(j.p)
    else if j.t = "cmd"
        command(j.c)
    end if
end sub

sub command(c as dynamic)
    if m.w = invalid or c = invalid then return
    if c = "toggle"
        toggle()
    else if c = "next"
        skip(1)
    else if c = "prev"
        skip(-1)
    else if c = "part"
        skipPart()
    else if c = "add"
        m.left = small(m.seg.sec, m.left + 10)
    else if c = "stop"
        leave()
        return
    end if
    status()
end sub

sub say(o as object)
    m.link.out = FormatJson(o)
end sub

sub status()
    if m.w = invalid
        if m.ended <> invalid then say(m.ended) else say({ t: "idle" })
        return
    end if
    say({ t: "status", id: m.w.id, s: { i: m.i, left: m.left, playing: m.playing, done: m.done } })
end sub

' ---- Loading ----
sub load(j as object)
    if type(j.segs) <> "roArray" or j.segs.count() = 0 or type(j.moves) <> "roAssociativeArray" or type(j.o) <> "roAssociativeArray" then return
    for each key in m.pics.keys()
        forget(key)
    end for
    m.w = j
    m.asked = ""
    m.pics = {}
    m.ended = invalid
    m.done = false
    m.i = 0
    m.total = 0
    m.after = CreateObject("roArray", j.segs.count(), true)
    for each s in j.segs
        m.total = m.total + s.sec
        m.after.push(m.total)
    end for
    for k = 0 to m.after.count() - 1
        m.after[k] = m.total - m.after[k]
    end for
    m.left = j.segs[0].sec
    m.playing = true
    if j.at <> invalid and j.at.i >= 0 and j.at.i < j.segs.count()
        m.i = Int(j.at.i)
        m.left = small(j.at.left, j.segs[m.i].sec)
        m.playing = j.at.playing = true
    end if
    for each id in m.sounds
        m.sounds[id].volume = Int(100 * j.o.volume)
    end for
    drawMap()
    m.ui.lobby.visible = false
    m.ui.show.visible = true
    m.ui.ask.visible = false
    m.clock.mark()
    m.beat = 0
    m.ui.tick.control = "start"
    enter()
    status()
    ask()
end sub

' Pictures come one move at a time, in the order the workout needs them.
sub ask()
    if m.w = invalid then return
    key = missing(m.i)
    if key = "" and m.keep = 999 then key = missing(0)
    ' Asking again starts the same pictures over, so that waits until the phone has had time to answer.
    if key = "" then return
    if key = m.asked and m.since.totalSeconds() < 10 then return
    m.asked = key
    m.since.mark()
    say({ t: "want", id: m.w.id, key: key, lite: m.lite })
end sub
sub forget(key as string)
    for each path in m.pics[key].files
        if path <> invalid then DeleteFile(path)
    end for
    m.pics.delete(key)
end sub
' The Roku is short of memory: keep the pictures for this move and the next few, and drop the others.
sub onTight()
    if not m.link.tight then return
    m.keep = 4
    m.lite = true
    trim()
end sub
sub trim()
    if m.w = invalid or m.keep = 999 then return
    near = {}
    for k = m.i to m.w.segs.count() - 1
        for each key in [m.w.segs[k].key, m.w.segs[k].key2]
            if key <> invalid and key <> "" then near[key] = true
        end for
        if near.count() >= m.keep then exit for
    end for
    for each key in m.pics.keys()
        if not near.doesExist(key) and m.shown <> m.w.id + key then forget(key)
    end for
end sub
function missing(start as integer) as string
    seen = {}
    for k = start to m.w.segs.count() - 1
        if seen.count() >= m.keep then return ""
        s = m.w.segs[k]
        for each key in [s.key, s.key2]
            if key <> invalid and key <> "" and not full(key) then return key
            if key <> invalid and key <> "" then seen[key] = true
        end for
    end for
    return ""
end function
function full(key as string) as boolean
    p = m.pics[key]
    return p <> invalid and p.got >= p.n
end function
sub picture(j as object)
    if m.w = invalid or j.id <> m.w.id or m.w.moves[j.key] = invalid then return
    p = m.pics[j.key]
    if p = invalid or p.n <> j.n
        p = { n: j.n, got: 0, files: CreateObject("roArray", j.n, true) }
        for k = 0 to j.n - 1
            p.files[k] = invalid
        end for
        m.pics[j.key] = p
    end if
    if j.i < p.n and p.files[j.i] = invalid and j.ok
        p.files[j.i] = j.path
        p.got = p.got + 1
    end if
    if j.i = p.n - 1
        m.asked = ""
        if full(j.key) and keyNow() = j.key then coach(j.key)
        ask()
    end if
end sub

' ---- The clock ----
sub onTick()
    if m.w = invalid then return
    dt = m.clock.totalMilliseconds() / 1000
    m.clock.mark()
    passed = dt
    m.free = m.free + dt
    if m.playing and not m.done
        loud = dt < 2
        while dt > 0 and not m.done
            s = m.seg
            before = m.left
            use = small(dt, before)
            m.left = before - use
            dt = dt - use
            if loud then cues(s, before)
            if m.left <= 0.000001 then advance()
        end while
    end if
    draw()
    m.beat = m.beat + passed
    if m.beat >= 1
        m.beat = 0
        status()
        ' The phone may have slept while its pictures were due.
        ask()
    end if
end sub

sub cues(s as object, before as float)
    n = Int(m.w.o.count)
    while n > 0
        least = 4
        if n > 3 then least = n * 2
        if before > n and m.left <= n and s.sec > least then sound("beep")
        n = n - 1
    end while
    if s.split = true and before > s.sec / 2 and m.left <= s.sec / 2
        sound("half")
        show()
    end if
    if s.goal = "required" and not repView(s, s.sec - before).done and repView(s, s.sec - m.left).done then sound("reps")
end sub

sub advance()
    if m.i >= m.w.segs.count() - 1
        finish()
        return
    end if
    was = m.seg.kind
    m.i = m.i + 1
    m.left = m.w.segs[m.i].sec
    if was = "work" or was = "warm" then sound("buzzer") else sound("go")
    enter()
    status()
end sub

sub finish()
    m.done = true
    m.playing = false
    m.left = 0
    sound("finish")
    status()
    m.ended = { t: "status", id: m.w.id, s: { i: m.i, left: 0, playing: false, done: true } }
    m.ui.state.text = "Workout complete"
    m.ui.name.text = "Great work"
    for each id in ["goal", "setline", "nextup", "cues"]
        m.ui[id].text = ""
    end for
    m.ui.reps.visible = false
    m.ui.dots.visible = false
    m.free = 0
end sub

sub skip(dir as integer)
    if m.done then return
    if dir > 0
        advance()
        return
    end if
    if m.seg.sec - m.left < 3 and m.i > 0 then m.i = m.i - 1
    m.left = m.w.segs[m.i].sec
    enter()
end sub
sub skipPart()
    if m.done then return
    b = m.seg.b
    k = m.i + 1
    while k < m.w.segs.count() and m.w.segs[k].b = b
        k = k + 1
    end while
    if k >= m.w.segs.count()
        m.i = k - 1
        finish()
        return
    end if
    m.i = k
    m.left = m.w.segs[k].sec
    enter()
end sub
sub toggle()
    if m.done then return
    m.playing = not m.playing
    m.ui.pausedl.visible = not m.playing
    m.ui.coach.opacity = 1
    if not m.playing then m.ui.coach.opacity = 0.35
end sub
sub leave()
    m.w = invalid
    m.ended = invalid
    m.ui.tick.control = "stop"
    m.ui.show.visible = false
    m.ui.ask.visible = false
    m.ui.lobby.visible = true
    m.ui.bg.color = "0x17191CFF"
    say({ t: "idle" })
end sub
sub sound(id as string)
    if m.w.o.sound = true then m.sounds[id].control = "play"
end sub

' ---- What one segment looks like ----
sub enter()
    m.seg = m.w.segs[m.i]
    m.mark = ""
    m.free = 0
    show()
    trim()
    ask()
end sub
function keyNow() as string
    s = m.seg
    if s.split = true and s.key2 <> invalid and s.sec - m.left >= s.sec / 2 then return s.key2
    if s.key = invalid then return ""
    return s.key
end function
sub show()
    s = m.seg
    u = m.ui
    dark = s.dark = true
    ink = "0xFFFFFFFF"
    if dark then ink = "0x17191CFF"
    u.bg.color = s.color
    for each id in ["block", "line2", "togo", "togo2", "state", "name", "goal", "setline", "clock", "ringn", "rephead", "phase", "repnote", "cues", "nextup", "beats"]
        u[id].color = ink
    end for
    u.tbar.color = ink
    fill = "0xFFCF1AFF"
    if dark then fill = ink
    u.rbar.color = fill
    for each p in m.rings
        p.blendColor = fill
    end for
    u.block.text = s.block
    u.line2.text = s.line2
    u.state.text = s.state
    if s.split = true
        side = "First side"
        if s.sec - m.left >= s.sec / 2 then side = "Second side"
        u.state.text = s.state + ". " + side
    end if
    u.name.text = s.name
    u.goal.text = s.goalt
    u.setline.text = s.set
    u.nextup.text = s.nextup
    u.dots.visible = s.of > 1
    dots(s, ink)
    pace = m.w.o.pace
    counts = s.reps > 0
    u.reps.visible = counts
    u.cues.visible = not counts
    u.cues.text = s.cues
    u.repnote.text = s.note
    round = pace.style = "circle" or pace.style = "both"
    bar = pace.style = "bar" or pace.style = "both"
    u.ring.visible = round
    u.ringn.visible = round
    m.wide = 880
    u.repside.translation = [96, 0]
    if round
        m.wide = 710
        u.repside.translation = [266, 0]
    end if
    tall = 46
    if pace.size = "s" then tall = 24
    if pace.size = "l" then tall = 60
    u.rback.visible = bar
    u.rbar.visible = bar
    u.rback.width = m.wide
    u.rback.height = tall
    u.rbar.height = tall
    u.phase.width = m.wide
    u.repnote.width = m.wide
    u.repnote.translation = [0, 902 + tall]
    if not bar then u.repnote.translation = [0, 902]
    u.pausedl.visible = not m.playing
    u.coach.opacity = 1
    if not m.playing then u.coach.opacity = 0.35
    coach(keyNow())
    draw()
end sub
sub dots(s as object, ink as string)
    g = m.ui.dots
    g.removeChildrenIndex(g.getChildCount(), 0)
    if s.of < 2 or s.of > 12 then return
    for k = 1 to s.of
        r = g.createChild("Rectangle")
        r.width = 40
        r.height = 18
        r.translation = [(k - 1) * 50, 0]
        r.color = ink
        r.opacity = 0.35
        if k < s.at then r.opacity = 1
        if k = s.at and s.kind = "work"
            r.opacity = 1
            r.color = m.ui.rbar.color
        end if
    end for
end sub
sub coach(key as string)
    g = m.ui.coach
    m.ui.wait.visible = false
    if key <> "" and not full(key)
        m.ui.wait.visible = true
        g.visible = false
        m.shown = ""
        return
    end if
    g.visible = key <> ""
    if key = "" or m.shown = m.w.id + key then return
    m.shown = m.w.id + key
    g.removeChildrenIndex(g.getChildCount(), 0)
    for each path in m.pics[key].files
        p = g.createChild("Poster")
        p.width = 784
        p.height = 784
        p.uri = path
        p.visible = false
    end for
    m.showing = -1
    m.old = []
end sub

' ---- Every frame ----
sub draw()
    s = m.seg
    u = m.ui
    el = s.sec - m.left
    rest = m.left + m.after[m.i]
    if m.done
        put(u.clock, "")
    else
        put(u.clock, time(m.left))
    end if
    put(u.togo, mmss(rest))
    u.tbar.width = 880 * m.left / s.sec
    gone = 1728 * (1 - rest / m.total)
    u.past.width = gone
    u.pin.translation = [91 + gone, 998]
    r = repView(s, el)
    if s.reps > 0
        shownRep = small(r.total, r.n + 1)
        f = 0
        if r.total > 0 then f = r.frac
        h = height(keyNow(), r.anim)
        if m.w.o.pace.fill = "lift" and h >= 0 and not r.done then f = h
        u.rbar.width = m.wide * f
        ring = Int(f * 36 + 0.5)
        if ring <> m.ringAt or not m.rings[ring].visible
            m.rings[m.ringAt].visible = false
            m.rings[ring].visible = true
            m.ringAt = ring
        end if
        word = "Pace rep "
        if s.goal = "required" then word = "Rep "
        if r.done
            put(u.ringn, "OK")
            put(u.rephead, "Reps done")
            put(u.phase, "")
        else
            put(u.ringn, shownRep.toStr())
            put(u.rephead, word + shownRep.toStr() + " of " + r.total.toStr())
            put(u.phase, r.phase)
        end if
        if m.w.o.pace.tick = true and r.mark <> "" and r.mark <> m.mark and m.playing
            ' Many Roku TVs play one sound at a time, so a tick must not take the place of the countdown.
            if m.mark <> "" and m.left > m.w.o.count
                if r.rising then sound("high") else sound("low")
            end if
            m.mark = r.mark
        end if
    end if
    key = keyNow()
    if key = "" or not full(key) or m.shown <> m.w.id + key then return
    mv = m.w.moves[key]
    at = r.anim
    if s.kind = "rest" or s.kind = "ready" or m.done then at = m.free
    n = m.pics[key].n
    turn = at / mv.cyc
    k = Int((turn - Int(turn)) * n)
    if k > n - 1 then k = n - 1
    if k <> m.showing
        g = m.ui.coach
        g.getChild(k).visible = true
        if m.showing >= 0 then m.old.push(m.showing)
        m.showing = k
    end if
    ' The last picture stays until the new one has loaded, so the coach never blinks.
    if m.old.count() > 0
        g = m.ui.coach
        if g.getChild(m.showing).loadStatus <> "loading"
            for each x in m.old
                if x <> m.showing then g.getChild(x).visible = false
            end for
            m.old = []
        end if
    end if
end sub

' Where a segment stands. The same sums as src/engine/player.ts, so the phone and the TV agree.
function repView(s as object, el as float) as object
    half = s.sec / 2
    t = el
    if s.split = true and el >= half then t = el - half
    out = { n: 0, total: 0, frac: 0, done: false, anim: t, phase: "", mark: "", rising: true }
    if s.reps = 0 or s.key = invalid or s.key = "" then return out
    mv = m.w.moves[s.key]
    natural = mv.cyc / mv.rpc
    total = s.reps
    span = s.sec
    if s.split = true
        total = Int((s.reps + 1) / 2)
        span = half
    end if
    slow = s.steps <> invalid and s.steps.count() > 0
    pace = s.repsec
    if s.goal = "optional" and not slow then pace = span / total
    f = t / pace
    n = Int(f + 0.000001)
    if n > total then n = total
    out.total = total
    out.n = n
    out.done = (s.goal = "required" or slow) and n >= total
    if out.done
        out.frac = 1
        out.anim = total * natural
        return out
    end if
    out.frac = f - Int(f + 0.000001)
    if out.frac < 0 then out.frac = 0
    out.anim = f * natural
    if not slow
        out.mark = n.toStr()
        return out
    end if
    k = Int(f + 0.000001)
    sec = t - k * pace
    steps = s.steps[k mod s.steps.count()]
    at = 0
    for x = 0 to steps.count() - 1
        p = steps[x]
        if sec < at + p.sec or x = steps.count() - 1
            q = 0
            if p.sec > 0 then q = (sec - at) / p.sec
            if q > 1 then q = 1
            out.anim = k * natural + p.a + (p.b - p.a) * q
            out.phase = p.say
            if p.sec >= 1.5 then out.phase = p.say + " " + up(at + p.sec - sec).toStr()
            out.mark = n.toStr() + "." + x.toStr()
            out.rising = p.up = true
            exit for
        end if
        at = at + p.sec
    end for
    return out
end function

' How far the weight has been lifted, 0 to 1, or -1 when the move has no way up and down.
function height(key as string, anim as float) as float
    h = invalid
    if key <> "" and m.w.moves[key] <> invalid then h = m.w.moves[key].h
    if h = invalid or h.count() = 0 then return -1
    turn = anim / m.w.moves[key].cyc
    x = (turn - Int(turn)) * h.count()
    k = Int(x)
    a = h[k mod h.count()]
    b = h[(k + 1) mod h.count()]
    return a + (b - a) * (x - k)
end function

sub drawMap()
    g = m.ui.map
    g.removeChildrenIndex(g.getChildCount(), 0)
    back = g.createChild("Rectangle")
    back.translation = [-3, -3]
    back.width = 1734
    back.height = 24
    back.color = "0xFFFFFFD9"
    x = 0
    last = -1
    wide = 0
    most = 0
    tint = ""
    for k = 0 to m.w.segs.count() - 1
        s = m.w.segs[k]
        ' In a long workout the short parts are thinner than a line, so neighbors share one in the color of the longest.
        if s.sec > most
            most = s.sec
            tint = s.mapc
        end if
        wide = wide + 1728 * s.sec / m.total
        if wide >= 6 or k = m.w.segs.count() - 1 or m.w.segs[k + 1].b <> s.b
            r = g.createChild("Rectangle")
            gap = 1.5
            if s.b <> last then gap = 4.5
            if gap > wide / 2 then gap = wide / 2
            last = s.b
            r.translation = [x + gap, 0]
            r.width = wide - gap
            r.height = 18
            r.color = tint
            x = x + wide
            wide = 0
            most = 0
        end if
    end for
end sub

sub pulse(l as dynamic)
    if type(l) <> "roArray" or m.w = invalid then return
    text = ""
    for each p in l
        if p.bpm > 0
            if text <> "" then text = text + "   "
            if l.count() > 1 then text = text + p.name + " "
            text = text + Int(p.bpm).toStr() + " bpm"
        end if
    end for
    m.ui.beats.text = text
end sub

' ---- The Roku remote ----
function onKeyEvent(key as string, press as boolean) as boolean
    if not press then return false
    if m.w = invalid then return false
    if m.ui.ask.visible
        if key = "OK"
            m.top.setFocus(true)
            leave()
        else if key = "back"
            m.ui.ask.visible = false
        end if
        return true
    end if
    if m.done
        leave()
        return true
    end if
    if key = "OK" or key = "play"
        command("toggle")
    else if key = "right" or key = "fastforward"
        command("next")
    else if key = "left" or key = "rewind"
        command("prev")
    else if key = "down" and (m.seg.kind = "warm" or m.seg.kind = "cool")
        command("part")
    else if key = "back"
        m.ui.ask.visible = true
    else
        return false
    end if
    return true
end function

' ---- Small helpers ----
' Writing the same words again still costs time on a small Roku.
sub put(node as object, text as string)
    if node.text <> text then node.text = text
end sub
' Models with 512 MB of memory, from developer.roku.com/dev/docs/hardware, and the older ones Roku no longer updates.
function isSmall(model as string) as boolean
    for each x in ["36", "37", "3800", "3840", "39", "42", "5000", "8000", "D000", "H000", "K000", "K8", "T100", "2", "30", "31", "34", "35"]
        ' The 4K models in the 39 series have 1 GB.
        if Left(model, Len(x)) = x then return not (Left(model, 4) = "3920" or Left(model, 4) = "3921" or Left(model, 3) = "394")
    end for
    return false
end function
function small(a as dynamic, b as dynamic) as dynamic
    if a < b then return a
    return b
end function
function up(x as float) as integer
    n = Int(x - 0.000001) + 1
    if n < 0 then n = 0
    return n
end function
function time(sec as float) as string
    if sec >= 60 then return mmss(sec)
    return up(sec).toStr()
end function
function mmss(x as float) as string
    n = up(x)
    s = (n mod 60).toStr()
    if Len(s) < 2 then s = "0" + s
    return Int(n / 60).toStr() + ":" + s
end function
