import{j as e}from"./iframe-JKEAQgqv.js";import{H as o}from"./Header-KFQsxpbw.js";import{P as p}from"./Page-DYvzXVTD.js";import{H as r}from"./HeaderLabel-BelhZnLg.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-B7Hnp5bu.js";import"./Box-kIVDYx5b.js";import"./styled-Nawc0AZJ.js";import"./Grid-eroz3ZRH.js";import"./makeStyles-3tSbU9PW.js";import"./Breadcrumbs-DDXlXA-e.js";import"./index-B9sM2jn7.js";import"./Popover-Db6eZhtm.js";import"./Modal-Do4CULTd.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-B-5HP0lr.js";import"./List-BQjDPMLi.js";import"./ListContext-B6fiiOO4.js";import"./ListItem-CuhhgBaR.js";import"./Link-BvzeDwvO.js";import"./index-BSks-Xvp.js";import"./lodash-BWjfBRkZ.js";import"./useApp-DaM75zxO.js";import"./index-H8_hJWT6.js";import"./useAnalytics-wh69FjkP.js";import"./Page-BTgjO6Yc.js";import"./useMediaQuery-CAyRyORq.js";import"./Tooltip-ezu6pN5i.js";import"./Popper-Bim5dT3i.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
