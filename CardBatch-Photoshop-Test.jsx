#target photoshop
// Standalone CardBatch desktop smoke test. Synthetic records only.
(function(){
    var root=null, lines=[], previous=app.displayDialogs, demoDoc=null;
    var original=app.documents.length ? app.activeDocument : null;
    var count=0, preview=null, ok=false, failure="";
    function requireTest(cond,msg){if(!cond) throw Error(msg);}
    function sizeCheck(d,tolerance){
        requireTest(Math.abs(d.width.as("px")-1125)<=tolerance &&
            Math.abs(d.height.as("px")-675)<=tolerance, "Unexpected canvas size");
    }
    function checkFile(f, isPdf, expected){
        requireTest(f.exists && f.length>0,"Missing or empty: "+f.name);
        var opened=null;
        try{
            if(isPdf){
                var options=new PDFOpenOptions();
                options.resolution=300;
                options.page=1;
                options.cropPage=CropToType.MEDIABOX;
                options.mode=OpenDocumentMode.CMYK;
                opened=app.open(f,options);
                sizeCheck(opened,2);
            }else{
                opened=app.open(f);
                sizeCheck(opened,0);
                requireTest(opened.mode===DocumentMode.CMYK,"PSD color mode");
                var ls=fields(opened);
                for(var q=0;q<4;q++) requireTest(ls[q].textItem.contents===expected[q],"Wrong "+keys[q]);
                if(!preview) preview=f;
            }
        }finally{if(opened) opened.close(SaveOptions.DONOTSAVECHANGES);}
    }
    var created=false;
// Creates a new unsaved demonstration template.
function makeDemo(){
    var units = app.preferences.rulerUnits, type = app.preferences.typeUnits;
    try {
        app.preferences.rulerUnits = Units.PIXELS;
        app.preferences.typeUnits = TypeUnits.POINTS;
        var d = app.documents.add(1125,675,300,"CardBatch Demo",NewDocumentMode.CMYK,DocumentFill.WHITE);
        function ink(accent) {
            var c = new SolidColor();
            c.cmyk.cyan = accent ? 0 : 100;
            c.cmyk.magenta = accent ? 65 : 75;
            c.cmyk.yellow = accent ? 96 : 40;
            c.cmyk.black = accent ? 0 : 52;
            return c;
        }
        function rect(x,y,w,h,a) {
            d.selection.select([[x,y],[x+w,y],[x+w,y+h],[x,y+h]]);
            d.selection.fill(ink(a)); d.selection.deselect();
        }
        rect(0,0,48,675,false); rect(48,0,10,675,true);
        rect(115,365,880,4,false); rect(115,365,165,4,true);
        function line(key,content,y,size,accent) {
            var l = d.artLayers.add(); l.kind = LayerKind.TEXT;
            var t = l.textItem;
            try { t.font = "ArialMT"; } catch (ignore) {} t.position = [115,y]; t.size = size; t.color = ink(accent);
            t.contents = content; l.name = key;
        }
        line("Brand","STUDIO   /   SAMPLE",128,8,true);
        line("Name","Alex Demo",250,19,false);
        line("Designation","Design Lead",312,10,false);
        line("Phone","+1 202 555 0113",475,10,false);
        line("Email","alex@example.com",540,10,false);
    } finally { app.preferences.rulerUnits = units; app.preferences.typeUnits = type; }
}
// CardBatch | MIT | ExtendScript ES3

    function trim(s) { return s.replace(/^\s+|\s+$/g, ""); }
    function csv(s) {
        s = s.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
        var rows = [], row = [], field = "", quoted = false, closed = false;
        for (var i = 0; i <= s.length; i++) {
            var c = i === s.length ? "\n" : s.charAt(i);
            if (quoted) {
                if (c !== '"') field += c;
                else if (s.charAt(i+1) === '"') { field += '"'; i++; }
                else { quoted = false; closed = true; }
            } else if (c === "," || c === "\n") {
                row.push(trim(field)); field = ""; closed = false;
                if (c === "\n") {
                    if (row.length > 1 || row[0]) rows.push(row);
                    row = [];
                }
            } else if (closed) throw Error("Unexpected character after closing quote.");
            else if (c === '"') {
                if (field.length) throw Error("Unexpected quote in CSV.");
                quoted = true;
            } else field += c;
        }
        if (quoted) throw Error("Unclosed quote in CSV.");
        return rows;
    }
    var keys = ["Name", "Designation", "Phone", "Email"];
    function records(s) {
        var rows = csv(s), result = [], order = [];
        if (rows.length < 2) throw Error("Include headers and at least one staff row.");
        if (rows[0].length !== keys.length) throw Error("Use four columns: " + keys.join(", "));
        for (var j = 0; j < keys.length; j++) {
            for (var k = 0; k < keys.length; k++)
                if (keys[j].toLowerCase() === rows[0][k].toLowerCase()) order[j] = k;
            if (order[j] === undefined) throw Error("Missing column: " + keys[j]);
        }
        for (var i = 1; i < rows.length; i++) {
            var r = [];
            if (rows[i].length !== keys.length) throw Error("Column count in record " + i);
            for (j = 0; j < keys.length; j++) {
                var value = rows[i][order[j]];
                if (!value || /[\x00-\x1f]/.test(value)) throw Error("Check " + keys[j] + " in record " + i);
                r.push(value);
            }
            if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(r[3])) throw Error("Check email in record " + i);
            result.push(r);
        }
        return result;
    }
    function stem(i, name) {
        return (i < 10 ? "0" : "") + i + "-" +
            (name.replace(/[\\\/:*?"<>|%#]/g, "_").slice(0,60).replace(/[. ]+$/, "") || "Card");
    }
    function fields(doc) {
        var found = [];
        function walk(parent, blocked) {
            for (var i = 0; i < parent.layers.length; i++) {
                var l = parent.layers[i], unavailable = blocked || !l.visible || l.allLocked;
                if (l.typename === "LayerSet") walk(l, unavailable);
                else for (var j = 0; j < keys.length; j++) {
                    if (l.name !== keys[j]) continue;
                    if (found[j]) throw Error("Duplicate layer: " + keys[j]);
                    if (unavailable || l.kind !== LayerKind.TEXT)
                        throw Error("Use a visible, unlocked text layer: " + keys[j]);
                    found[j] = l;
                }
            }
        }
        walk(doc, false);
        for (var j = 0; j < keys.length; j++)
            if (!found[j]) throw Error("Missing text layer: " + keys[j]);
        return found;
    }
    function read(f) {
        f.encoding = "UTF-8";
        if (!f.open("r")) throw Error("Cannot read CSV.");
        try { return f.read(); } finally { f.close(); }
    }
    function batch() {
        if (!app.documents.length) throw Error("Open a layered template first. Try DemoCard.jsx.");
        var source = app.activeDocument;
        fields(source);
        var data = records("Name,Designation,Phone,Email\nAlex Demo,Manager,+1 202 555 0113,alex@example.com\nSam Sample,Designer,+1 202 555 0114,sam@example.com");
        for (var n=3;n<=12;n++) data.push(["Demo "+n,"Design Lead","000"+n,"sample"+n+"@example.com"]);
        var out = Folder.desktop;
        root = new Folder(out.fullName + "/CardBatch-Test-" + new Date().getTime());
        if (root.exists || !root.create()) throw Error("Cannot create a fresh output folder.");
        created=true; var done = 0, errors = [], old = app.displayDialogs;
        try {
            app.displayDialogs = DialogModes.NO;
            for (var i = 0; i < data.length; i++) {
                var id = stem(i+1, data[i][0]), copy = null;
                try {
                    var folder = new Folder(root.fullName + "/" + id);
                    if (folder.exists || !folder.create()) throw Error("Cannot create destination.");
                    app.activeDocument = source;
                    copy = source.duplicate(id, false);
                    app.activeDocument = copy;
                    var targets = fields(copy);
                    for (var j = 0; j < keys.length; j++) {
                        targets[j].textItem.contents = data[i][j];
                        targets[j].name = keys[j];
                    }
                    var base = folder.fullName + "/" + id;
                    var psd = new PhotoshopSaveOptions();
                    psd.layers = true; psd.embedColorProfile = true;
                    copy.saveAs(new File(base+".psd"), psd, true, Extension.LOWERCASE);
                    copy.flatten();
                    var pdf = new PDFSaveOptions();
                    pdf.preserveEditing = false; pdf.embedColorProfile = true;
                    copy.saveAs(new File(base+".pdf"), pdf, true, Extension.LOWERCASE);
                    done++;
                } catch (e) { errors.push("Record " + (i+1) + ": " + e.message); }
                finally { if (copy) copy.close(SaveOptions.DONOTSAVECHANGES); }
            }
        } finally { app.displayDialogs = old; app.activeDocument = source; }

        lines.push("Exports completed: "+done+"/12");
        for(var z=0;z<errors.length;z++)lines.push(errors[z]);
        for(var row=0;row<data.length;row++){
            var tag=stem(row+1,data[row][0]);
            for(var kind=0;kind<2;kind++){
                var ext=kind?".pdf":".psd";
                try{
                    checkFile(new File(root.fullName+"/"+tag+"/"+tag+ext),kind,data[row]);
                    count++;lines.push("PASS "+tag+ext);
                }catch(err){lines.push("FAIL "+tag+ext+"  "+err.message);}
            }
        }
        requireTest(fields(source)[1].textItem.contents==="Design Lead","Demo template changed");
        ok=(count===24 && done===12);
    }
    try {
        app.displayDialogs=DialogModes.NO;
        makeDemo();
        demoDoc=app.activeDocument;
        requireTest(demoDoc!==original,"Could not create demo");
        batch();
    }catch(ex){failure=ex.message+" (line "+ex.line+")";ok=false;}
    finally{
        try{
            if(demoDoc && demoDoc!==original)demoDoc.close(SaveOptions.DONOTSAVECHANGES);
            if(preview)app.open(preview);
            else if(original)app.activeDocument=original;
        }catch(viewErr){lines.push("Preview: "+viewErr.message);}
        app.displayDialogs=previous;
    }
    var result=(ok?"PASS":"FAIL")+"  "+count+"/24 files verified in Photoshop "+app.version;
    var message=result+"\n"+failure;
    if(root && root.exists && created){
        message+="\n"+root.fsName;
        var log=new File(root.fullName+"/Test-report.txt");
        log.encoding="UTF-8";
        if(log.open("w")){log.write(message+"\n"+lines.join("\n"));log.close();}
        else message+="\nCould not write test log.";
    }
    alert(message);
}());
