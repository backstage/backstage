import{j as e}from"./iframe-C9QcaO5d.js";import{H as o}from"./Header-DOzYuR5P.js";import{P as p}from"./Page-DwF5EXs0.js";import{H as r}from"./HeaderLabel-n-f4UYCS.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-BlpnAHUL.js";import"./Box-CvMJCwNL.js";import"./styled-DivZehE1.js";import"./Grid-BVUOCUX5.js";import"./makeStyles-B9LasxsH.js";import"./Breadcrumbs-BsSbpMPc.js";import"./index-B9sM2jn7.js";import"./Popover-DXy11qGI.js";import"./Modal-pypuKMHj.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-CeT0qXLU.js";import"./List-DjChAE2b.js";import"./ListContext-Cg0-GKDC.js";import"./ListItem-BXKGHotZ.js";import"./Link-Bbmf4pwa.js";import"./index-B4i52ooy.js";import"./lodash-BxTJAaMe.js";import"./useApp-B3wYpWKV.js";import"./index-D7fci6R7.js";import"./useAnalytics-D0fhlMSH.js";import"./Page-BbWchKg7.js";import"./useMediaQuery-BNzwBood.js";import"./Tooltip-WGnXReYR.js";import"./Popper-CVtCHvwp.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
