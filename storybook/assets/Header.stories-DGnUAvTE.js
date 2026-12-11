import{j as e}from"./iframe-D_DdQ-Pr.js";import{H as o}from"./Header-BhqFPCDy.js";import{P as p}from"./Page-jwuOAfoQ.js";import{H as r}from"./HeaderLabel-Tv_izZKr.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-bGxah2gx.js";import"./Box-BSUpF-_n.js";import"./styled-CpthwMAl.js";import"./Grid-BMG7krsW.js";import"./makeStyles-B6ick5vl.js";import"./Breadcrumbs-yPejwJfn.js";import"./index-B9sM2jn7.js";import"./Popover-CDuekdaA.js";import"./Modal-D0BYmxUx.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-Cy4Zq97H.js";import"./List-BBuQ1tbI.js";import"./ListContext-FB2xCtc1.js";import"./ListItem-h9EiUaQb.js";import"./Link-DL80Vzkj.js";import"./index-uWLZnRJJ.js";import"./lodash-BeFoz0Oe.js";import"./useApp-eQom_P2I.js";import"./index-DSy8NTW0.js";import"./useAnalytics-CSUpMkEK.js";import"./Page-BuGMKrOW.js";import"./useMediaQuery-B-U8jdgC.js";import"./Tooltip-SdDIaQDq.js";import"./Popper-KVk-B5NP.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
  type: string;
  title: string;
  subtitle: string;
}) => {
  const {
    type
  } = args;
  return <Page themeId={type}>
      <Header {...args}>{labels}</Header>
    </Page>;
}`,...t.parameters?.docs?.source}}};const z=["Default"];export{t as Default,z as __namedExportsOrder,k as default};
