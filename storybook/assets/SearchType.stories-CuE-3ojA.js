import{aJ as h,aK as y,aL as T,aM as x,aC as S,j as e,P as _,X as V}from"./iframe-DIzYURGG.js";import{M as j}from"./MenuBook-Bh-IpIeT.js";import{S as u}from"./SearchType-CKI9ZKuQ.js";import{s as g,M as P}from"./api-B7K4JYaf.js";import{S as R}from"./SearchContext-71gCS-zr.js";import{S as m}from"./Grid-BwVJYRoQ.js";import"./preload-helper-PPVm8Dsz.js";import"./ExpandMore-Cw-19uOg.js";import"./useAsync-BRiXsCBE.js";import"./useMountedState-dwi_6SIA.js";import"./translation-BGQT_Zh9.js";import"./Box-Dd3D3vOV.js";import"./styled-0Z99DvJM.js";import"./AccordionDetails-CzZfX4Pz.js";import"./index-B9sM2jn7.js";import"./Collapse-Ldt6Vikz.js";import"./List-Ch2re-IP.js";import"./ListContext-DYqVr-31.js";import"./Divider-DNmu3dZ6.js";import"./ListItem-5lStQ7xs.js";import"./ListItemIcon-VA_rJvcY.js";import"./ListItemText-CKyrCMq2.js";import"./makeStyles-BiGiiSgg.js";import"./Tabs-BsF1Hm2C.js";import"./KeyboardArrowRight-DK5z9NTk.js";import"./FormLabel-CsO_EwYX.js";import"./formControlState-YxiCfNkt.js";import"./InputLabel-D3rk0WOQ.js";import"./Select-aE81sy0C.js";import"./Popover-CTMzwDEK.js";import"./Modal-6qnLBN41.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-CtYWfh-j.js";import"./MenuItem-Di-SCH_U.js";import"./Checkbox-X62Dp8kD.js";import"./SwitchBase-BkNA6d08.js";import"./Chip-Cz5H6q6R.js";import"./useAnalytics-RU_0cBLZ.js";import"./lodash-CT00A4ZK.js";var a={},d;function q(){if(d)return a;d=1;var r=h(),n=y();Object.defineProperty(a,"__esModule",{value:!0}),a.default=void 0;var c=n(T()),l=r(x()),p=(0,l.default)(c.createElement("path",{d:"M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"}),"Person");return a.default=p,a}var D=q();const I=S(D);var o={},v;function M(){if(v)return o;v=1;var r=h(),n=y();Object.defineProperty(o,"__esModule",{value:!0}),o.default=void 0;var c=n(T()),l=r(x()),p=(0,l.default)(c.createElement("path",{d:"M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"}),"Description");return o.default=p,o}var A=M();const b=S(A),Te={title:"Plugins/Search/SearchType",component:u,decorators:[r=>e.jsx(V,{apis:[[g,new P]],children:e.jsx(R,{children:e.jsx(m,{container:!0,direction:"row",children:e.jsx(m,{item:!0,xs:4,children:e.jsx(r,{})})})})})],tags:["!manifest"]},f=["value-1","value-2","value-3"],t=()=>e.jsx(_,{style:{padding:10},children:e.jsx(u,{name:"Search type",values:f,defaultValue:f[0]})}),i=()=>e.jsx(u.Accordion,{name:"Result Types",defaultValue:"value-1",types:[{value:"value-1",name:"Value One",icon:e.jsx(j,{})},{value:"value-2",name:"Value Two",icon:e.jsx(b,{})},{value:"value-3",name:"Value Three",icon:e.jsx(I,{})}]}),s=()=>e.jsx(u.Tabs,{defaultValue:"value-1",types:[{value:"value-1",name:"Value One"},{value:"value-2",name:"Value Two"},{value:"value-3",name:"Value Three"}]});t.__docgenInfo={description:"",methods:[],displayName:"Default"};i.__docgenInfo={description:"",methods:[],displayName:"Accordion"};s.__docgenInfo={description:"",methods:[],displayName:"Tabs"};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`() => {
  return <Paper style={{
    padding: 10
  }}>
      <SearchType name="Search type" values={values} defaultValue={values[0]} />
    </Paper>;
}`,...t.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`() => {
  return <SearchType.Accordion name="Result Types" defaultValue="value-1" types={[{
    value: 'value-1',
    name: 'Value One',
    icon: <CatalogIcon />
  }, {
    value: 'value-2',
    name: 'Value Two',
    icon: <DocsIcon />
  }, {
    value: 'value-3',
    name: 'Value Three',
    icon: <UsersGroupsIcon />
  }]} />;
}`,...i.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`() => {
  return <SearchType.Tabs defaultValue="value-1" types={[{
    value: 'value-1',
    name: 'Value One'
  }, {
    value: 'value-2',
    name: 'Value Two'
  }, {
    value: 'value-3',
    name: 'Value Three'
  }]} />;
}`,...s.parameters?.docs?.source}}};const xe=["Default","Accordion","Tabs"];export{i as Accordion,t as Default,s as Tabs,xe as __namedExportsOrder,Te as default};
