import * as T from 'three'
import atlas from './materials/warung.jpg'

// Warung and painted houses occupy different rows of the same texture.
let sheet
export function villageAtlas(){
 if(!sheet){
  sheet=new T.TextureLoader().load(atlas)
  sheet.colorSpace=T.SRGBColorSpace
  sheet.anisotropy=4
 }
 return sheet
}
