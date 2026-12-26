#target photoshop
// Creates a new unsaved demonstration template.
(function () {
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
            t.position = [115,y]; t.size = size; t.color = ink(accent);
            t.contents = content; l.name = key;
        }
        line("Brand","STUDIO   /   SAMPLE",128,8,true);
        line("Name","Alex Demo",250,19,false);
        line("Designation","Design Lead",312,10,false);
        line("Phone","+1 202 555 0113",475,10,false);
        line("Email","alex@example.com",540,10,false);
    } finally { app.preferences.rulerUnits = units; app.preferences.typeUnits = type; }
}());
