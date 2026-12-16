import{aJ as h,aK as y,aL as T,aM as x,X as S,j as e,P as _,Y as V}from"./iframe-CF0-AcsJ.js";import{M as j}from"./MenuBook-BML2vP1O.js";import{S as u}from"./SearchType-kscPQf_W.js";import{s as g,M as P}from"./api-XgoTOfzF.js";import{S as R}from"./SearchContext-D57fmC1o.js";import{S as m}from"./Grid-0al6eVYl.js";import"./preload-helper-PPVm8Dsz.js";import"./ExpandMore-CF_qFnGj.js";import"./useAsync-tRy6dpkb.js";import"./useMountedState-CdsbrvaG.js";import"./translation-B7d6dBDf.js";import"./Box-BgSOQ_Z8.js";import"./styled-DMis8aLC.js";import"./AccordionDetails-DdiZ7RKj.js";import"./index-B9sM2jn7.js";import"./Collapse-CtSucsq0.js";import"./List-B2w4UnVg.js";import"./ListContext-B9I49c45.js";import"./Separator-D69LCGMj.js";import"./Separator-D1CvN6z7.js";import"./utils-D4RJMG6x.js";import"./useObjectRef-ZjImbC00.js";import"./filterDOMProps-DsT7Nngk.js";import"./openLink-B85UO-Ar.js";import"./CollectionBuilder-DUKLAZ6k.js";import"./Hidden-BlahNl2H.js";import"./ListItem-6fIdGV13.js";import"./ListItemIcon-DqDl7xFu.js";import"./ListItemText-C7alHFDZ.js";import"./makeStyles-BGlpbkx1.js";import"./Tabs-CB_1HCiD.js";import"./KeyboardArrowRight-DwZyhP3Q.js";import"./FormLabel-CWjtaxnZ.js";import"./formControlState-BegSe9MX.js";import"./InputLabel-UNVE8xbR.js";import"./Select-3ltyKLrf.js";import"./Popover-O4vg2Qce.js";import"./Modal-DBZKlhJF.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-Chewrn7s.js";import"./MenuItem-BYPXkQwx.js";import"./Checkbox-CXRFwjxs.js";import"./SwitchBase-PLT_U8UR.js";import"./Chip-DAXvH-he.js";import"./useAnalytics-BXOm7C1D.js";import"./lodash--8JkhlNf.js";var a={},d;function q(){if(d)return a;d=1;var r=h(),n=y();Object.defineProperty(a,"__esModule",{value:!0}),a.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"}),"Person");return a.default=l,a}var D=q();const I=S(D);var o={},v;function M(){if(v)return o;v=1;var r=h(),n=y();Object.defineProperty(o,"__esModule",{value:!0}),o.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"}),"Description");return o.default=l,o}var A=M();const b=S(A),Pe={title:"Plugins/Search/SearchType",component:u,decorators:[r=>e.jsx(V,{apis:[[g,new P]],children:e.jsx(R,{children:e.jsx(m,{container:!0,direction:"row",children:e.jsx(m,{item:!0,xs:4,children:e.jsx(r,{})})})})})],tags:["!manifest"]},f=["value-1","value-2","value-3"],t=()=>e.jsx(_,{style:{padding:10},children:e.jsx(u,{name:"Search type",values:f,defaultValue:f[0]})}),i=()=>e.jsx(u.Accordion,{name:"Result Types",defaultValue:"value-1",types:[{value:"value-1",name:"Value One",icon:e.jsx(j,{})},{value:"value-2",name:"Value Two",icon:e.jsx(b,{})},{value:"value-3",name:"Value Three",icon:e.jsx(I,{})}]}),s=()=>e.jsx(u.Tabs,{defaultValue:"value-1",types:[{value:"value-1",name:"Value One"},{value:"value-2",name:"Value Two"},{value:"value-3",name:"Value Three"}]});t.__docgenInfo={description:"",methods:[],displayName:"Default"};i.__docgenInfo={description:"",methods:[],displayName:"Accordion"};s.__docgenInfo={description:"",methods:[],displayName:"Tabs"};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`() => {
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
}`,...s.parameters?.docs?.source}}};const Re=["Default","Accordion","Tabs"];export{i as Accordion,t as Default,s as Tabs,Re as __namedExportsOrder,Pe as default};
