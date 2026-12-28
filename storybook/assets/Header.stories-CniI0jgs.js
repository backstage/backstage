import{j as e}from"./iframe-Cwfxd84X.js";import{H as o}from"./Header-yK7d4imv.js";import{P as p}from"./Page-B6cM2u2t.js";import{H as r}from"./HeaderLabel-CGOAaa-9.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-D0F3uvRn.js";import"./Box-B4DgKTqG.js";import"./styled-Ddr5tRTd.js";import"./Grid-Tal3aHRY.js";import"./makeStyles-heFLZb9Z.js";import"./Breadcrumbs-B0bibhSu.js";import"./index-B9sM2jn7.js";import"./Popover-D8DDhNn4.js";import"./Modal-DFze_-5M.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-Ds_MySAQ.js";import"./List-BN9zBdpb.js";import"./ListContext-CrAEKFTD.js";import"./ListItem-B6mz3t8F.js";import"./Link-BCak0Yc7.js";import"./index-6cxpfgv_.js";import"./lodash-Bi5wsHix.js";import"./useApp-BsOQS6si.js";import"./index-BCaTiDMj.js";import"./useAnalytics-CD6d48-M.js";import"./Page-mi68b1Hz.js";import"./useMediaQuery-CV34Gd1Y.js";import"./Tooltip-I7LPCsdz.js";import"./Popper-CknA5t-O.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
