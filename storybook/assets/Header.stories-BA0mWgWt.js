import{j as e}from"./iframe-XwtndbO8.js";import{H as o}from"./Header-ChbxJm_G.js";import{P as p}from"./Page-B5mke0uf.js";import{H as r}from"./HeaderLabel-CFIx5Pmd.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-CLhk4-P1.js";import"./Box-CDAQb1Ir.js";import"./styled-Dv3qYaTm.js";import"./Grid-D513z6rC.js";import"./makeStyles-DqfOfnte.js";import"./Breadcrumbs-CwP9jaUJ.js";import"./index-B9sM2jn7.js";import"./Popover-DTz8Uk3q.js";import"./Modal-CGK07hQr.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-D8qO7oJs.js";import"./List-DAY2n_AX.js";import"./ListContext-BWQv0Cvv.js";import"./ListItem-j4hLsm1-.js";import"./Link-CEuQ2dCm.js";import"./index-cX39nONS.js";import"./lodash-DuAVa9O4.js";import"./useApp-DkVrTKBL.js";import"./index-CVZ5iPEd.js";import"./useAnalytics-erY998KG.js";import"./Page-DZvnNKSH.js";import"./useMediaQuery-CYWRQLcs.js";import"./Tooltip-71Dds7HD.js";import"./Popper-Dv7QfgUD.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
