sub init()
    m.top.functionName = "serve"
end sub

sub serve()
    port = CreateObject("roMessagePort")
    m.top.observeField("out", port)
    m.conns = {}
    ' Newer models warn before they run out of memory. The smallest old ones do not have this.
    memory = CreateObject("roAppMemoryMonitor")
    if memory <> invalid
        memory.setMessagePort(port)
        memory.enableMemoryWarningEvent(true)
    end if
    server = listenOn(8765, port)
    while true
        pause = 1000
        if m.conns.count() > 0 then pause = 50
        event = wait(pause, port)
        if type(event) = "roSocketEvent"
            id = event.getSocketID()
            if server <> invalid and id = server.getID()
                if server.isReadable() then join(server.accept(), port)
            else
                read(id.toStr())
            end if
        else if type(event) = "roAppMemoryNotificationEvent" or type(event) = "roAppMemoryMonitorEvent"
            m.top.tight = true
        else if type(event) = "roSGNodeEvent"
            tell(event.getData())
        else if server = invalid
            server = listenOn(8765, port)
        end if
        ' One event can stand for more data than a single read returns, so anything left is read here.
        for each id in m.conns.keys()
            c = m.conns[id]
            while c <> invalid and c.sock.getCountRcvBuf() > 0
                read(id)
                c = m.conns[id]
            end while
        end for
    end while
end sub

function listenOn(n as integer, port as object) as object
    s = CreateObject("roStreamSocket")
    a = CreateObject("roSocketAddress")
    a.setPort(n)
    s.setMessagePort(port)
    s.setAddress(a)
    s.notifyReadable(true)
    s.listen(4)
    if not s.eOK()
        s.close()
        return invalid
    end if
    return s
end function

sub join(c as dynamic, port as object)
    if c = invalid then return
    if m.conns.count() >= 4
        c.close()
        return
    end if
    c.setMessagePort(port)
    c.notifyReadable(true)
    m.conns[c.getID().toStr()] = { sock: c, buf: "" }
    m.top.up = true
end sub

sub quit(id as string)
    c = m.conns[id]
    if c = invalid then return
    c.sock.close()
    m.conns.delete(id)
    m.top.up = m.conns.count() > 0
end sub

sub read(id as string)
    c = m.conns[id]
    if c = invalid then return
    if broken(c.sock)
        quit(id)
        return
    end if
    data = c.sock.receiveStr(65536)
    if data = invalid or Len(data) = 0
        ' Readable with nothing to read means that the phone hung up. Otherwise it was all read before.
        if c.sock.isReadable() then quit(id)
        return
    end if
    from = Len(c.buf) + 1
    c.buf = c.buf + data
    ' A line that never ends is not from the app.
    if Len(c.buf) > 3000000
        quit(id)
        return
    end if
    at = Instr(from, c.buf, Chr(10))
    if at = 0 and Left(c.buf, 1) <> "{"
        quit(id)
        return
    end if
    while at > 0
        line = Left(c.buf, at - 1)
        c.buf = Mid(c.buf, at + 1)
        ' Web pages can only send web requests, which do not start like this.
        if Left(line, 1) <> "{"
            quit(id)
            return
        end if
        take(line)
        at = Instr(1, c.buf, Chr(10))
    end while
end sub

sub take(line as string)
    j = ParseJson(line)
    if type(j) <> "roAssociativeArray" or not isText(j.t) then return
    if j.t = "img"
        if not isText(j.key) or not isText(j.d) or not isNum(j.i) or not isNum(j.n) or not isText(j.id) then return
        safe = CreateObject("roRegex", "^m[0-9]{1,3}$", "")
        if not safe.isMatch(j.key) or j.i < 0 or j.i > 23 then return
        bytes = CreateObject("roByteArray")
        bytes.fromBase64String(j.d)
        ' The name holds the workout too, so pictures from the last one are never shown again.
        path = "tmp:/" + j.key + "_" + Int(j.i).toStr() + "_" + digest(j.id) + ".jpg"
        ok = bytes.writeFile(path)
        m.top.msg = { t: "img", id: j.id, key: j.key, i: Int(j.i), n: Int(j.n), path: path, ok: ok }
    else
        m.top.msg = j
    end if
end sub

function digest(s as string) as string
    b = CreateObject("roByteArray")
    b.fromAsciiString(s)
    d = CreateObject("roEVPDigest")
    d.setup("md5")
    return Left(d.process(b), 8)
end function

sub tell(s as dynamic)
    if s = invalid then return
    for each id in m.conns.keys()
        c = m.conns[id]
        c.sock.sendStr(s + Chr(10))
        if broken(c.sock) then quit(id)
    end for
end sub

function isText(v as dynamic) as boolean
    return type(v) = "roString" or type(v) = "String"
end function
function isNum(v as dynamic) as boolean
    t = type(v)
    return t = "Integer" or t = "roInt" or t = "roInteger" or t = "Float" or t = "roFloat" or t = "Double" or t = "roDouble" or t = "LongInteger"
end function
' A socket that is only waiting for data is not broken.
function broken(s as object) as boolean
    return not (s.eOK() or s.eAgain() or s.eWouldBlock() or s.eInProgress())
end function
