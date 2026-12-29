import{j as e}from"./iframe-BlM7CLkO.js";import{H as o}from"./Header-DqebsInz.js";import{P as p}from"./Page-BovnidX7.js";import{H as r}from"./HeaderLabel-Co4LFcbN.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-CnfLREYw.js";import"./Box-BcDK0AQc.js";import"./styled-fNdlg4Pr.js";import"./Grid-gxShcyVu.js";import"./makeStyles-aNteA64Z.js";import"./Breadcrumbs-BM9-dC9W.js";import"./index-B9sM2jn7.js";import"./Popover-B--d_dOG.js";import"./Modal-C6IyvRUW.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-5n-VrwL1.js";import"./List-Cv9b5IFz.js";import"./ListContext-3xG2E3mn.js";import"./ListItem-BIFvhVCV.js";import"./Link-b_qdczur.js";import"./index-BY5YzNxM.js";import"./lodash-CsEjIxXX.js";import"./useApp-DHRBq41d.js";import"./index-CAGuPtvf.js";import"./useAnalytics-Co7qd1Jt.js";import"./Page-Dr9BGPLN.js";import"./useMediaQuery-Sy9h_6QD.js";import"./Tooltip-3BzTA02U.js";import"./Popper-DvEk04ba.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
