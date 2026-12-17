import{j as e}from"./iframe-BFv1KBRp.js";import{H as o}from"./Header-B-k6LwpE.js";import{P as p}from"./Page-CJEAgTrX.js";import{H as r}from"./HeaderLabel-Cbb-K5VK.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-Bm6qX9_N.js";import"./Box-1F2-PrOu.js";import"./styled-B9BZWCfL.js";import"./Grid-DEav0Irs.js";import"./makeStyles-CPVujuya.js";import"./Breadcrumbs-DWprf2h9.js";import"./index-B9sM2jn7.js";import"./Popover-BqT715DQ.js";import"./Modal-O7HR-lro.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-51fGi6gP.js";import"./List-BT6fCg45.js";import"./ListContext-gOWPC7xb.js";import"./ListItem-BAqsZ4EW.js";import"./Link-CGSmK-g1.js";import"./index-Di3VzuL0.js";import"./lodash-gKJT__ud.js";import"./useApp-CKuEl0YG.js";import"./index-DhlBhLYj.js";import"./useAnalytics-DrKQtBJH.js";import"./Page-DF1uNxxY.js";import"./useMediaQuery-BqFXnR9w.js";import"./Tooltip-CADWQdf7.js";import"./Popper-CZsNkW3N.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
