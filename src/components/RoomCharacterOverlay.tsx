import React, {useEffect,useState} from 'react';
import {Pressable,StyleSheet,View,type LayoutChangeEvent} from 'react-native';
import {boxStyle} from '../furniture/catalog';
import {PANORAMA,PANORAMA_CHAIR_CONTACT,PANORAMA_PROPS,panoramaBounds} from '../home/panorama';
import {HOME_CANVAS,STUDY_SEAT} from '../home/slots';
import type {WardrobeLayout} from '../home/state';
import {SeatedPipReactions} from '../character/reactions/SeatedPipReactions';
import {Pip} from '../character/Pip';
import {usePipReactions} from '../character/reactions/PipReactionsProvider';

const CHARACTER_SCALE=.93;
const PANORAMA_CHARACTER_HEIGHT=.31;
const LAPTOP_CEL_HIPS={x:.517,y:.64};
const laptopBox=PANORAMA_PROPS.laptopPip;
const seatedHeight=PANORAMA.height*PANORAMA_CHARACTER_HEIGHT*CHARACTER_SCALE*398/560;
const laptopScale=seatedHeight/(laptopBox.height*440/541);
const panoramaLaptopStyle=boxStyle(panoramaBounds({
  x:PANORAMA_CHAIR_CONTACT.x+(laptopBox.x-PANORAMA_CHAIR_CONTACT.x)*laptopScale,
  y:PANORAMA_CHAIR_CONTACT.y+(laptopBox.y-PANORAMA_CHAIR_CONTACT.y)*laptopScale,
  width:laptopBox.width*laptopScale,height:laptopBox.height*laptopScale,
}));

/** Pip is already comfortably seated when a room appears. No arrival walk,
 * stand-up or chair hop runs on mount or after a viewport resize. */
export function RoomCharacterOverlay({mode,hidden=false,onSettledChange,equipped,panoramic=false,roomVisible=true}: {
  mode:'personal'|'study-together';hidden?:boolean;onSettledChange?:(settled:boolean)=>void;
  equipped?:WardrobeLayout;homeIdle?:boolean;panoramic?:boolean;ambientMotion?:boolean;roomVisible?:boolean;
}){
  const {playWithPip}=usePipReactions();
  const [size,setSize]=useState({width:0,height:0});
  const onLayout=({nativeEvent:{layout}}:LayoutChangeEvent)=>setSize(current=>current.width===layout.width&&current.height===layout.height?current:{width:layout.width,height:layout.height});
  useEffect(()=>{if(size.width>0)onSettledChange?.(true);},[size.width,onSettledChange]);
  const h=size.height*.43,w=size.width*.46;
  const greeting=roomVisible&&!hidden?<Pressable accessibilityRole="button" accessibilityLabel="Play with Pip" accessibilityHint="Tap for a wave, celebration, stretch or smile. Available outside focus sessions." onPress={playWithPip} style={styles.greeting}/>:null;
  return <View pointerEvents="box-none" onLayout={onLayout} style={[StyleSheet.absoluteFill,styles.overlay,panoramic&&styles.panorama,hidden&&styles.hidden]}>
    {mode==='personal'&&size.width>0&&(panoramic?
      <View pointerEvents="box-none" testID="igloo-seated-laptop" style={[styles.absolute,panoramaLaptopStyle]}><SeatedPipReactions enabled={roomVisible&&!hidden} equipped={equipped} alwaysStudying allowAmbientCoffee={false}/>{greeting}</View>:
      <View style={[styles.absolute,{left:size.width*.57-w/2,top:size.height*.56-h/2,width:w,height:h,transform:[{scale:CHARACTER_SCALE}]}]}>
        <View testID="igloo-seated-laptop" style={[styles.studyPose,{transform:[
          {translateX:size.width*(STUDY_SEAT.x/HOME_CANVAS.width-LAPTOP_CEL_HIPS.x)/CHARACTER_SCALE},
          {translateY:size.height*(STUDY_SEAT.y/HOME_CANVAS.height-LAPTOP_CEL_HIPS.y)/CHARACTER_SCALE},
        ]}]}><SeatedPipReactions enabled={roomVisible&&!hidden} equipped={equipped} alwaysStudying allowAmbientCoffee={false}/>{greeting}</View>
      </View>)}
    {mode==='study-together'&&[['8%','36%','26%','19%'],['66%','36%','26%','19%'],['5%','54%','31%','20%'],['64%','54%','31%','20%']].map(([left,top,width,height],index)=><View key={index} style={[styles.absolute,{left,top,width,height} as any]}><Pip pose="sitting" equipped={{}} enabled={roomVisible&&!hidden}/></View>)}
  </View>;
}
const styles=StyleSheet.create({absolute:{position:'absolute'},overlay:{zIndex:1},panorama:{zIndex:5},studyPose:{position:'absolute',left:'6%',width:'76%',top:'15.5%',height:'68%'},greeting:{position:'absolute',left:'22%',top:'18%',width:'56%',height:'58%',minWidth:44,minHeight:44},hidden:{opacity:0}});
