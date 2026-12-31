import{j as e}from"./iframe-CwWUWm1g.js";import{H as o}from"./Header-FmnuIjNz.js";import{P as p}from"./Page-itW6UMik.js";import{H as r}from"./HeaderLabel-CCoHzrzB.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-N9DSWyzH.js";import"./Box-BT7us7bQ.js";import"./styled-Ci2gZWav.js";import"./Grid-i-4XhruL.js";import"./makeStyles-KYUPvA0v.js";import"./Breadcrumbs-DKHY-rnm.js";import"./index-B9sM2jn7.js";import"./Popover-D5NF4pcd.js";import"./Modal-BGkboyPr.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-CkgFLjCm.js";import"./List-WELcCygH.js";import"./ListContext-E7U20hRO.js";import"./ListItem-DUNqA_LU.js";import"./Link-DnzZ0Y3K.js";import"./index-BDdHohtE.js";import"./lodash-BdiBT-R6.js";import"./useApp-3SkXNntr.js";import"./index-C2_WtRPq.js";import"./useAnalytics-BGX4IF7B.js";import"./Page-DHvNKoU6.js";import"./useMediaQuery-BxZ9Y0As.js";import"./Tooltip-BA6SWGbU.js";import"./Popper-CUQADxlk.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
