// Recorta una imagen: recortar.swift entrada salida x y ancho alto [anchoFinal]
import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

let a = CommandLine.arguments
guard a.count >= 7, let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: a[1]) as CFURL, nil),
      let img = CGImageSourceCreateImageAtIndex(src, 0, nil) else { print("uso: recortar entrada salida x y ancho alto [anchoFinal]"); exit(1) }
let rect = CGRect(x: Int(a[3])!, y: Int(a[4])!, width: Int(a[5])!, height: Int(a[6])!)
guard var out = img.cropping(to: rect) else { print("recorte fuera de la imagen"); exit(1) }
if a.count >= 8, let anchoFinal = Int(a[7]), anchoFinal < out.width {
  let altoFinal = out.height * anchoFinal / out.width
  let ctx = CGContext(data: nil, width: anchoFinal, height: altoFinal, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
  ctx.interpolationQuality = .high
  ctx.draw(out, in: CGRect(x: 0, y: 0, width: anchoFinal, height: altoFinal))
  out = ctx.makeImage()!
}
let dest = CGImageDestinationCreateWithURL(URL(fileURLWithPath: a[2]) as CFURL, UTType.jpeg.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(dest, out, [kCGImageDestinationLossyCompressionQuality: 0.82] as CFDictionary)
CGImageDestinationFinalize(dest)
print("\(out.width)x\(out.height) -> \(a[2])")
