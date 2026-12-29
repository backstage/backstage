import{aE as x,r as b,aF as f,j as e,p as P}from"./iframe-DTXOtOZy.js";import{T as y}from"./TestRouter-Bg3-3tzZ.js";import{P as l}from"./PluginHeader-Ci9b5Zmr.js";import{C as p}from"./Container-Nz98VeYB.js";import{T as t}from"./Text-DdlSo9B5.js";import{B as j}from"./BUIProvider-dY7GrwJv.js";import"./preload-helper-PPVm8Dsz.js";import"./index-jYZ2XcOv.js";import"./index-DCju3XKR.js";import"./utils-MkFKO6if.js";import"./useObjectRef-CIEsT_q6.js";import"./useCollection-y91t-Fb1.js";import"./CollectionBuilder-jrprUP2N.js";import"./filterDOMProps-BPZYYRmM.js";import"./openLink-6FD6YHd-.js";import"./Hidden-BSbNdDku.js";import"./keyboard-Ca4nYyx2.js";import"./getMetaValue-CU0VvuAr.js";import"./FocusScope-C9tMhMHL.js";import"./useEvent-BJ-iJDIa.js";import"./useFocusRing-BvzMcejy.js";import"./I18nProvider-BZwNWYaz.js";import"./usePress-Bxua8ZZv.js";import"./textSelection-CoSa7Rk4.js";import"./useControlledState-GURAuWfY.js";import"./Link-DThTUv5b.js";import"./useLink-eDrWVwkR.js";import"./useHover-DGe9Vy1b.js";import"./useLocalizedStringFormatter-VYvHEzj5.js";import"./Button-DmoqzWnY.js";import"./Label-CuVlE5rk.js";import"./useLabel-CXhVEpe2.js";import"./useLabels-pfzjUnho.js";import"./number-BfM61LZI.js";import"./useButton-CSbGpo9h.js";import"./Menu-dyfo9JuF.js";import"./Autocomplete-4xgGQIkQ.js";import"./useLoadMoreSentinel-DjwMdCXS.js";import"./Input-Dhbzs7Hj.js";import"./ListBox-Bm7EzjzN.js";import"./SelectionIndicator-BiCiuc5d.js";import"./Separator-BNb23lbq.js";import"./Text-DYQVXMLT.js";import"./useListState-CKXEn4c3.js";import"./Dialog-DMPoDDDW.js";import"./Heading-CC4GZbwC.js";import"./useOverlayTriggerState-DPSCHDLA.js";import"./VisuallyHidden-DHt-jw_u.js";import"./animation-C9F86sgJ.js";import"./SearchField-NQjBdzEv.js";import"./FieldError-BmOCB3Ow.js";import"./Form-DksU7y3D.js";import"./useFormValidation-SZybrpdd.js";import"./useTextField-3fd0xrd1.js";import"./useField-D6oe9XJt.js";import"./useFormReset--LmhP8AR.js";import"./Virtualizer-yud6l1wd.js";import"./useFilter-CRKSnVmb.js";import"./getNodeText-79mImkhk.js";import"./BUIRoutingProvider-DgCQv4CT.js";import"./Link-DTfjvMze.js";import"./Tooltip-C1mvWt1V.js";import"./useTooltipTriggerState-BMmVhOsl.js";import"./VisuallyHidden-CcPQgkq9.js";import"./Tabs-DaBo-OjA.js";import"./useHasTabbableChild-Bs_HPJb9.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const Ee=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,Ee as __namedExportsOrder};
