import{j as e}from"./iframe-szdneZM6.js";import{H as o}from"./Header-fTC7A3qe.js";import{P as p}from"./Page-CXKQp1MO.js";import{H as r}from"./HeaderLabel-CLbdoNxI.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-CykedKv9.js";import"./Box-D4YQiuBY.js";import"./styled-DJRbxj96.js";import"./Grid-SiCYL2Wo.js";import"./makeStyles-SgP2m-mJ.js";import"./Breadcrumbs-Cj0shOLU.js";import"./index-B9sM2jn7.js";import"./Popover-DU4ztPpu.js";import"./Modal-Cx2oDEd0.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-CKfBM1rp.js";import"./List-C3w9skM3.js";import"./ListContext-BDK0epAV.js";import"./ListItem-DPFos1Ld.js";import"./Link-B2M_yq-3.js";import"./index-IoNi5qzc.js";import"./lodash-DRPFCqf6.js";import"./useApp-QawD6r60.js";import"./index-2ao5BfCM.js";import"./useAnalytics-BqPgCJIU.js";import"./Page-BBNtyHSy.js";import"./useMediaQuery-Iswl7jT7.js";import"./Tooltip-bD-W_2KN.js";import"./Popper-DSOuP5pZ.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
