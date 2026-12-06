import {imageInfo} from "../src/files/image-info";
describe("Product image boundaries",()=>{
 const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/vXcAAAAASUVORK5CYII=","base64");
 it("recognizes dimensions of a complete PNG container",()=>expect(imageInfo(png)).toMatchObject({mime:"image/png",width:1,height:1}));
 it("rejects truncated image containers and executable text",()=>{expect(imageInfo(png.subarray(0,24))).toBeNull();expect(imageInfo(Buffer.from('<svg onload="alert(1)"></svg>'))).toBeNull()});
 it("rejects declared dimensions that would exhaust a browser",()=>{const large=Buffer.from(png);large.writeUInt32BE(20000,16);expect(imageInfo(large)).toBeNull()});
});
